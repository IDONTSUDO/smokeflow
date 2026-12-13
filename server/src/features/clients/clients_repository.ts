import { PrismaClient, type Prisma } from "@prisma/client";
import { Result } from "../../core/helpers/result";
import type { ClientSearchModel } from "./clients";

const client = new PrismaClient();
const pageSize = 20;

const searchFilter = ({ prop, value, isFlag }: ClientSearchModel): Prisma.ClientWhereInput => {
  if (prop === "id") return { id: Number(value) };
  if (prop === "createDate") {
    const start = new Date(value + "T00:00:00+03:00");
    return { createDate: { gte: start, lt: new Date(start.getTime() + 86400000) } };
  }
  if (isFlag) return { [prop]: value === "true" };
  return { [prop]: { contains: value.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" } };
};

export const clientsRepository = {
  readPage: (page: number, search?: ClientSearchModel) => Result.safe(async () => {
    const where = search && searchFilter(search);
    const [data, totalCount] = await client.$transaction([
      client.client.findMany({ where, orderBy: { id: "desc" }, skip: (page - 1) * pageSize, take: pageSize }),
      client.client.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return { data, totalCount, totalPages: Math.ceil(totalCount / pageSize), currentPage: page };
  }),
};
