import type { CrudFilter } from "../../core/store/crud_search_store";
import { z } from "zod";

export const contacts = [
  { value: "fullName", label: "ФИО" },
  { value: "phone", label: "Телефон" },
  { value: "telegrammMessengerUserName", label: "Telegram" },
  { value: "maxMessengerUserName", label: "MAX" },
] as const;

export const flags = [
  { value: "isTelegrammMessengerIntegrate", label: "Telegram подключён" },
  { value: "isMaxMessengerIntegrate", label: "MAX подключён" },
  { value: "isBlockMessages", label: "Сообщения заблокированы" },
  { value: "userIsBlockBotTelegramm", label: "Клиент заблокировал бота в Telegram" },
  { value: "userIsBlockBotMax", label: "Клиент заблокировал бота в MAX" },
] as const;

export const clientSchema = z.object({
  fullName: z.string().nullable(),
  phone: z.string().nullable(),
  telegrammMessengerUserName: z.string().nullable(),
  maxMessengerUserName: z.string().nullable(),
  isTelegrammMessengerIntegrate: z.boolean(),
  isMaxMessengerIntegrate: z.boolean(),
  isBlockMessages: z.boolean(),
  userIsBlockBotTelegramm: z.boolean(),
  userIsBlockBotMax: z.boolean(),
  id: z.number().int(),
  createDate: z.string(),
});

export const clientsPageSchema = z.object({
  data: clientSchema.array(),
  totalCount: z.number().int(),
  totalPages: z.number().int(),
  currentPage: z.number().int(),
});

export type Client = z.infer<typeof clientSchema>;
export type ClientInput = Omit<Client, "id" | "createDate">;
export const clientFields = [
  ...contacts, ...flags,
  { value: "id", label: "ID" },
  { value: "createDate", label: "Дата создания" },
] as const;
export type ClientSearch = CrudFilter<typeof clientFields[number]["value"]>;
export type ClientsPage = z.infer<typeof clientsPageSchema>;
