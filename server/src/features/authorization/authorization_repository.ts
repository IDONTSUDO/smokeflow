import { PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";

const client = new PrismaClient();

export const authorizationRepository = {
  ensureRoot: () => Result.safe(async () => {
    await client.user.createMany({
      data: { login: "root", password: "root" },
      skipDuplicates: true,
    });
  }),
};
