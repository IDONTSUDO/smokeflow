import { z } from 'zod';

import { Result } from '../../core/helper/result';
import {
 HttpMethod, HttpRepository,
} from '../../core/repository/http_repository';
import type {
 StorageInput, StorageSearch,
} from './storage_model';
import {
 storageItemSchema, storagePageSchema,
} from './storage_model';

const http = new HttpRepository();

const request = async <T>(
  method: HttpMethod,
  path: string,
  schema: z.ZodType<T>,
  message: string,
  body?: { name: string } | StorageInput | (StorageSearch & { page: number }),
): Promise<Result<string, T>> =>
  (await http._jsonRequest<unknown>(method, path, body)).fold(
    (data) => {
      const parsed = schema.safeParse(data);

      return parsed.success ? Result.ok(parsed.data) : Result.error(message);
    },
    ({ status }) => Result.error(status === 401
      ? 'Войдите в учётную запись заново.'
      : message),
  );

export const storageRepository = {
  searchUnits: (name: string) => request(
    HttpMethod.POST, '/search/measurement-unit', z.object({ units: z.array(z.string()) }),
    'Не удалось загрузить единицы измерения.', { name },
  ),
  createUnit: (name: string) => request(
    HttpMethod.POST, '/create/new/measurement-unit', z.object({ name: z.string() }),
    'Не удалось добавить единицу измерения.', { name },
  ),
  read: (page: number) => request(
    HttpMethod.GET, `/get/all/storage?page=${page}`, storagePageSchema,
    'Не удалось загрузить склад.',
  ),
  search: (page: number, search: StorageSearch) => request(
    HttpMethod.POST, '/search/storage', storagePageSchema,
    'Не удалось выполнить поиск по складу.', { ...search, page },
  ),
  create: (input: StorageInput) => request(
    HttpMethod.POST, '/create/new/storage', storageItemSchema,
    'Не удалось добавить позицию.', input,
  ),
};
