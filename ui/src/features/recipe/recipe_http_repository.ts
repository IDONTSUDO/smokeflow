import { z } from "zod";
import { Result } from "../../core/helper/result";
import { HttpMethod, HttpRepository } from "../../core/repository/http_repository";
import { recipePageSchema, type RecipeFilter, type RecipeInput } from "./recipe_model";

const http = new HttpRepository();

const request = async <T>(path: string, schema: z.ZodType<T>, body?: object, method = body ? HttpMethod.POST : HttpMethod.GET): Promise<Result<string, T>> =>
  (await http._jsonRequest<unknown>(method, path, body)).fold(
    response => {
      const parsed = schema.safeParse(response);
      return parsed.success ? Result.ok(parsed.data) : Result.error("Не удалось прочитать ответ сервера.");
    },
    ({ status }) => {
      if (status === 401) return Result.error("Войдите в учётную запись заново.");
      if (status === 409) return Result.error("Компонент больше не найден на складе. Выберите его заново.");
      if (status === 400) return Result.error("Проверьте цену, название и расход компонентов.");
      return Result.error("Не удалось выполнить запрос. Повторите попытку.");
    },
  );

export const recipeRepository = {
  tags: (query: string) => request("/search/recipe-tags", z.array(z.string()), { query }),
  read: (page: number, search: RecipeFilter | null) => search
    ? request("/search/recipe", recipePageSchema, { ...search, page })
    : request(`/get/all/recipe?page=${page}`, recipePageSchema),
  updateDescription: (id: number, description: string) =>
    request("/edit/recipe/description", z.object({ id: z.number().int() }), { id, description }, HttpMethod.PUT),
  updatePrice: (id: number, salePrice: string | null) =>
    request("/edit/recipe/price", z.object({ id: z.number().int() }), { id, salePrice }, HttpMethod.PUT),
  create: (input: RecipeInput) => request("/create/new/recipe", z.object({ id: z.number().int() }), input),
};
