import type { Prisma } from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";

import type { StorageModel, StorageCreateModel, StorageEditModel, StorageSearchModel } from "./storage_model";

const client = new PrismaClient();

export type Catalog = "measurementUnit" | "productType" | "productCategory" | "productBrand";

const ensureEntry = (db: Prisma.TransactionClient, catalog: Catalog, name: string) => {
  const key = name.toLowerCase();
  const args = { where: { key }, create: { name, key }, update: { key }, select: { name: true } };
  return {
    measurementUnit: () => db.measurementUnit.upsert(args),
    productType: () => db.productType.upsert(args),
    productCategory: () => db.productCategory.upsert(args),
    productBrand: () => db.productBrand.upsert(args),
  }[catalog]();
};

const itemData = async (db: Prisma.TransactionClient, item: StorageModel) => {
  const unit = await ensureEntry(db, "measurementUnit", item.unitsOfMeasurement);
  const optional = async (catalog: Catalog, value?: string | null) =>
    value ? (await ensureEntry(db, catalog, value)).name : value === undefined ? undefined : null;
  return {
    name: item.name, unitsOfMeasurement: unit.name, unitCost: item.unitCost,
    productType: await optional("productType", item.productType),
    category: await optional("productCategory", item.category),
    brand: await optional("productBrand", item.brand),
  };
};

export const storageRepository = {
  searchCatalog: (catalog: Catalog, name: string) => Result.safe(async () => {
    const key = name.toLowerCase();
    const exact = { where: { key }, select: { name: true } };
    const matches = {
      where: { key: { contains: key.replace(/[\\%_]/g, "\\$&"), not: key } },
      select: { name: true }, orderBy: { key: "asc" as const }, take: 20,
    };
    const [first, others] = await client.$transaction([
      {
        measurementUnit: () => client.measurementUnit.findUnique(exact),
        productType: () => client.productType.findUnique(exact),
        productCategory: () => client.productCategory.findUnique(exact),
        productBrand: () => client.productBrand.findUnique(exact),
      }[catalog](),
      {
        measurementUnit: () => client.measurementUnit.findMany(matches),
        productType: () => client.productType.findMany(matches),
        productCategory: () => client.productCategory.findMany(matches),
        productBrand: () => client.productBrand.findMany(matches),
      }[catalog](),
    ]);
    return (first ? [first, ...others] : others).map(entry => entry.name);
  }),

  createEntry: (catalog: Catalog, name: string) => Result.safe(async () => await ensureEntry(client, catalog, name)),

  create: (item: StorageCreateModel) => Result.safe(async () =>
    await client.$transaction(async db => db.storage.create({
      data: { ...await itemData(db, item), currentBalance: item.initialBalance, actualBalance: item.initialBalance },
    })),
  ),

  update: (item: StorageEditModel) => Result.safe(async () =>
    await client.$transaction(async db => {
      const changed = item.actualBalance !== item.previousBalance;
      return db.storage.update({
        where: { id: item.id, actualBalance: changed ? item.previousBalance : undefined },
        data: { ...await itemData(db, item), actualBalance: changed ? item.actualBalance : undefined },
      });
    }),
  ),

  readPage: (page: number, pageSize: number, search?: StorageSearchModel) => Result.safe(async () => {
    const where: Prisma.StorageWhereInput | undefined = search && {
      [search.field]: { contains: search.query.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" },
    };
    const [data, totalCount] = await client.$transaction([
      client.storage.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      client.storage.count({ where }),
    ], { isolationLevel: "RepeatableRead" });

    return { data, totalCount, totalPages: Math.ceil(totalCount / pageSize), currentPage: page };
  }),
};
