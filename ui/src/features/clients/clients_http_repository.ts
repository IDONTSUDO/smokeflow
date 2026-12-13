import { z } from "zod";
import { Result } from "../../core/helper/result";
import { HttpMethod, HttpRepository } from "../../core/repository/http_repository";
import { clientSchema, historySchema, clientsPageSchema, type ClientInput, type ClientSearch } from "./clients_model";

const http = new HttpRepository();

const request = async <T>(method: HttpMethod, path: string, schema: z.ZodType<T>, body?: object): Promise<Result<string, T>> =>
  (await http._jsonRequest<unknown>(method, path, body)).fold(
    response => {
      const parsed = schema.safeParse(response);
      return parsed.success ? Result.ok(parsed.data) : Result.error("Некорректный ответ сервера.");
    },
    ({ status }) => Result.error(status === 401 ? "Войдите в учётную запись заново."
      : status === 400 ? "Проверьте данные клиента и повторите операцию."
      : "Не удалось выполнить запрос. Повторите попытку."),
  );

export const clientsRepository = {
  history: (id: number, page: number) => request(HttpMethod.POST, "/clients/history", historySchema, { id, page }),
  read: (page: number, search: ClientSearch | null) => search
    ? request(HttpMethod.POST, "/find/clients", clientsPageSchema, { prop: search.field, value: search.query, page })
    : request(HttpMethod.GET, `/get/all/clients?page=${page}`, clientsPageSchema),
  save: (id: number | null, input: ClientInput) => id === null
    ? request(HttpMethod.POST, "/create/new/clients", clientSchema.transform(() => true), input)
    : request(HttpMethod.PUT, "/edit/clients", clientSchema.transform(() => true), { ...input, id }),
  remove: (id: number) => request(HttpMethod.POST, `/delete/clients?id=${id}`, z.literal("delete").transform(() => true)),
};
