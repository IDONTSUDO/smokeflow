import type { Prisma } from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";

import type { StorageModel, StorageSearchModel } from "./storage_model";

const client = new PrismaClient();

export type Catalog = "measurementUnit" | "productType";

const ensureEntry = (db: Prisma.TransactionClient, catalog: Catalog, name: string) => {
  const key = name.toLowerCase();
  const args = { where: { key }, create: { name, key }, update: { key }, select: { name: true } };
  return catalog === "productType" ? db.productType.upsert(args) : db.measurementUnit.upsert(args);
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
      catalog === "productType" ? client.productType.findUnique(exact) : client.measurementUnit.findUnique(exact),
      catalog === "productType" ? client.productType.findMany(matches) : client.measurementUnit.findMany(matches),
    ]);
    return (first ? [first, ...others] : others).map(entry => entry.name);
  }),

  createEntry: (catalog: Catalog, name: string) => Result.safe(async () => await ensureEntry(client, catalog, name)),

  create: ({ name, unitsOfMeasurement, productType, unitCost, initialBalance }: StorageModel) => Result.safe(async () =>
    await client.$transaction(async db => {
      const unit = await ensureEntry(db, "measurementUnit", unitsOfMeasurement);
      const type = productType ? await ensureEntry(db, "productType", productType) : null;
      return db.storage.create({
        data: { name, productType: type?.name, unitsOfMeasurement: unit.name, unitCost, currentBalance: initialBalance, actualBalance: initialBalance },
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
