import type { Prisma } from "@prisma/client";
import { PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";

import type { StorageModel, StorageSearchModel } from "./storage_model";

const client = new PrismaClient();

const ensureUnit = (db: Prisma.TransactionClient, name: string) =>
  db.measurementUnit.upsert({
    where: { key: name.toLowerCase() },
    create: { name, key: name.toLowerCase() },
    update: { key: name.toLowerCase() },
    select: { name: true },
  });

export const storageRepository = {
  searchUnits: (name: string) => Result.safe(async () => {
    const key = name.toLowerCase();
    const [exact, matches] = await client.$transaction([
      client.measurementUnit.findUnique({ where: { key }, select: { name: true } }),
      client.measurementUnit.findMany({
        where: { key: { contains: key.replace(/[\\%_]/g, "\\$&"), not: key } },
        select: { name: true }, orderBy: { key: "asc" }, take: 20,
      }),
    ]);
    return { units: (exact ? [exact, ...matches] : matches).map(unit => unit.name) };
  }),

  createUnit: (name: string) => Result.safe(async () => await ensureUnit(client, name)),

  create: ({ name, unitsOfMeasurement, unitCost, initialBalance }: StorageModel) => Result.safe(async () =>
    await client.$transaction(async db => {
      const unit = await ensureUnit(db, unitsOfMeasurement);
      return db.storage.create({
        data: { name, unitsOfMeasurement: unit.name, unitCost, currentBalance: initialBalance, actualBalance: initialBalance },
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
