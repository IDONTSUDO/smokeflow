import { z } from "zod";
import { Result } from "../../core/helper/result";
import { HttpMethod, HttpRepository } from "../../core/repository/http_repository";
import { shiftSchema } from "./waiter_shift_model";
import type { Command, Shift } from "./waiter_shift_model";

const http = new HttpRepository();
const path = "/waiter-shift";
const response = z.object({ id: z.number().int().positive() });

export const shiftRepository = {
  requestId: () => Result.safe(() => crypto.randomUUID()),

  async visits(): Promise<Result<string, Pick<Shift, "visits" | "templates">>> {
    return (await http._jsonRequest<unknown>(HttpMethod.GET, path + "/visits")).fold(
      data => {
        const parsed = shiftSchema.pick({ visits: true, templates: true }).safeParse(data);
        return parsed.success ? Result.ok(parsed.data) : Result.error("Некорректные данные столов.");
      },
      () => Result.error("Не удалось обновить столы."),
    );
  },

  async read(): Promise<Result<string, Shift>> {
    return (await http._jsonRequest<unknown>(HttpMethod.GET, path)).fold(
      data => {
        const parsed = shiftSchema.safeParse(data);
        return parsed.success ? Result.ok(parsed.data) : Result.error("Некорректные данные смены.");
      },
      error => Result.error(error.status === 401 ? "Войдите в систему заново." : "Не удалось загрузить смену."),
    );
  },

  async save(command: Command): Promise<Result<string, number>> {
    if (command.action === "delete-template") {
      return (await http._jsonRequest<unknown>(HttpMethod.POST, path + "/delete-template?id=" + command.id)).fold(
        value => value === "delete" ? Result.ok(command.id) : Result.error("Не удалось удалить шаблон."),
        () => Result.error("Не удалось удалить шаблон."),
      );
    }
    const { action, ...data } = command;
    return (await http._jsonRequest<unknown>(action === "guests" ? HttpMethod.PUT : HttpMethod.POST, path + "/" + action, data)).fold(
      value => {
        const parsed = response.safeParse(value);
        return parsed.success ? Result.ok(parsed.data.id) : Result.error("Проверьте результат операции после обновления.");
      },
      error => Result.error(error.status === 409 ? "Данные изменились. Проверьте стол, гостей и остатки."
        : error.status === 401 ? "Войдите в систему заново." : "Не удалось подтвердить операцию. Обновите смену."),
    );
  },
};
