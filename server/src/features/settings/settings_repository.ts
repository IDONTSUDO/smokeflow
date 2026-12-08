import { PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { Result } from "../../core/helpers/result";

const client = new PrismaClient();

export const settingsRepository = {
  read: (userId: number) => Result.safe(async () => await client.settings.findUnique({
    where: { userId },
    select: { revision: true, building: true },
  })),

  save: (userId: number, revision: number, building: Prisma.InputJsonObject) => Result.safe(async () => {
    const nextRevision = revision + 1;
    const { count } = revision === 0
      ? await client.settings.createMany({
        data: { userId, revision: nextRevision, building },
        skipDuplicates: true,
      })
      : await client.settings.updateMany({
        where: { userId, revision },
        data: { revision: nextRevision, building },
      });
    return { revision: count === 1 ? nextRevision : null };
  }),
};
