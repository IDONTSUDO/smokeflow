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

export const preferences = [
  { value: "strengthPreference", label: "Предпочтения по крепости", maxLength: 100 },
  { value: "favoriteFlavors", label: "Любимые вкусы", maxLength: 500 },
  { value: "excludedFlavors", label: "Стоп-лист вкусов", maxLength: 500 },
  { value: "staffComment", label: "Комментарий персонала", maxLength: 2000 },
] as const;

export const historySchema = z.object({
  visitCount: z.number().int(),
  lastVisit: z.string().nullable(),
  hasMore: z.boolean(),
  orders: z.array(z.object({
    id: z.number(), createdAt: z.string(), visit: z.object({ number: z.number() }),
    lines: z.array(z.object({ name: z.string(), quantity: z.number(), unit: z.string() })),
  })),
});
export type ClientHistory = z.infer<typeof historySchema>;

export const clientSchema = z.object({
  strengthPreference: z.string().nullable(),
  favoriteFlavors: z.string().nullable(),
  excludedFlavors: z.string().nullable(),
  staffComment: z.string().nullable(),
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
  ...contacts, ...preferences, ...flags,
  { value: "id", label: "ID" },
  { value: "createDate", label: "Дата создания" },
] as const;
export type ClientSearch = CrudFilter<typeof clientFields[number]["value"]>;
export type ClientsPage = z.infer<typeof clientsPageSchema>;
