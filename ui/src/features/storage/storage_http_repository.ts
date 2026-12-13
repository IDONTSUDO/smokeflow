import { z } from 'zod';

import { Result } from '../../core/helper/result';
import {
 HttpMethod, HttpRepository,
} from '../../core/repository/http_repository';
import type {
 CatalogField, StorageEditInput, StorageInput, StorageSearch,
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
  body?: { name: string } | StorageInput | StorageEditInput | (StorageSearch & { page: number }),
): Promise<Result<string, T>> =>
  (await http._jsonRequest<unknown>(method, path, body)).fold(
    (data) => {
      const parsed = schema.safeParse(data);

      return parsed.success ? Result.ok(parsed.data) : Result.error(message);
    },
    ({ status }) => Result.error(status === 401
      ? 'Войдите в учётную запись заново.'
      : status === 409 ? 'Остаток изменился или позиция удалена. Закройте форму и откройте позицию заново.' : message),
  );

const catalogs = {
  unitsOfMeasurement: { path: 'measurement-unit', key: 'units' },
  productType: { path: 'product-type', key: 'types' },
  category: { path: 'product-category', key: 'categories' },
  brand: { path: 'product-brand', key: 'brands' },
} satisfies Record<CatalogField, { path: string; key: string }>;

export const storageRepository = {
  searchCatalog: (field: CatalogField, name: string) => {
    const { path, key } = catalogs[field];
    return request(HttpMethod.POST, `/search/${path}`,
      z.object({ [key]: z.array(z.string()) }).transform(data => data[key]),
      'Не удалось загрузить справочник.', { name });
  },
  createEntry: (field: CatalogField, name: string) => request(
    HttpMethod.POST, `/create/new/${catalogs[field].path}`,
    z.object({ name: z.string() }), 'Не удалось добавить запись в справочник.', { name },
  ),
  read: (page: number) => request(
    HttpMethod.GET, `/get/all/storage?page=${page}`, storagePageSchema,
    'Не удалось загрузить склад.',
  ),
  search: (page: number, search: StorageSearch) => request(
    HttpMethod.POST, '/search/storage', storagePageSchema,
    'Не удалось выполнить поиск по складу.', { ...search, page },
  ),
  update: (input: StorageEditInput) => request(
    HttpMethod.PUT, '/edit/storage', storageItemSchema,
    'Не удалось изменить позицию.', input,
  ),
  create: (input: StorageInput) => request(
    HttpMethod.POST, '/create/new/storage', storageItemSchema,
    'Не удалось добавить позицию.', input,
  ),
};
