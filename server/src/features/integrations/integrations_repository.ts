import { PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";
import type { IntegrationModel, MessengerProvider } from "./integrations_model";

const client = new PrismaClient();
const select = { chatId: true, token: true } as const;
const toSummary = (record: { chatId: string; token: string } | null) => ({
  chatId: record?.chatId ?? "",
  hasToken: Boolean(record?.token),
});

export const integrationsRepository = {
  read: (provider: MessengerProvider) => Result.safe(async () =>
    toSummary(await client.messengerIntegration.findUnique({
      where: { provider },
      select,
    })),
  ),

  save: (provider: MessengerProvider, { chatId, token }: IntegrationModel) => Result.safe(async () =>
    toSummary(await client.messengerIntegration.upsert({
      where: { provider },
      create: { provider, chatId, token: token ?? "" },
      update: { chatId, ...(token === undefined ? {} : { token }) },
      select,
    })),
  ),
};
