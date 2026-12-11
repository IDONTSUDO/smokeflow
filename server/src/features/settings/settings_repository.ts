import { PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";
import { Result } from "../../core/helpers/result";

const client = new PrismaClient();
const scope = "global";

export const settingsRepository = {
  read: () => Result.safe(async () => await client.settings.findUnique({
    where: { scope },
    select: { revision: true, building: true },
  })),

  save: (revision: number, building: Prisma.InputJsonObject) => Result.safe(async () => {
    const nextRevision = revision + 1;
    const { count } = revision === 0
      ? await client.settings.createMany({
        data: { scope, revision: nextRevision, building },
        skipDuplicates: true,
      })
      : await client.settings.updateMany({
        where: { scope, revision },
        data: { revision: nextRevision, building },
      });
    return { revision: count === 1 ? nextRevision : null };
  }),
};
