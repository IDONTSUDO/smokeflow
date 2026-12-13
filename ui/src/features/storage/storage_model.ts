import type { CrudFilter } from '../../core/store/crud_search_store';
import { z } from 'zod';

export const storageItemSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  brand: z.string().nullable(),
  category: z.string().nullable(),
  productType: z.string().nullable(),
  unitsOfMeasurement: z.string(),
  actualBalance: z.coerce.number(),
  unitCost: z.number(),
});

export const storagePageSchema = z.object({
  data: z.array(storageItemSchema),
  totalCount: z.number().int().nonnegative(),
  totalPages: z.number().int().nonnegative(),
  currentPage: z.number().int().positive(),
});

export const storageFields = [
  { key: 'name', label: 'Наименование', maxLength: 200 },
  { key: 'brand', label: 'Бренд', maxLength: 50 },
  { key: 'category', label: 'Категория', maxLength: 50 },
  { key: 'productType', label: 'Тип товара', maxLength: 50 },
  { key: 'unitsOfMeasurement', label: 'Единица измерения', maxLength: 50 },
  { key: 'initialBalance', label: 'Начальный остаток', maxLength: 10 },
  { key: 'unitCost', label: 'Себестоимость за единицу', maxLength: 17 },
] as const;

export type StorageDraft = Record<(typeof storageFields)[number]['key'], string>;
export type StorageInput = Omit<StorageDraft, 'initialBalance' | 'unitCost'> & {
  initialBalance: number;
  unitCost: number;
};
export type StorageEditInput = Omit<StorageInput, 'initialBalance'> & {
  id: number;
  actualBalance: number;
  previousBalance: number;
};
export type StorageItem = z.infer<typeof storageItemSchema>;
export type StoragePage = z.infer<typeof storagePageSchema>;

export const storageSearchFields = [
  { value: 'name', label: 'Наименование' },
  { value: 'brand', label: 'Бренд' },
  { value: 'category', label: 'Категория' },
  { value: 'productType', label: 'Тип товара' },
  { value: 'unitsOfMeasurement', label: 'Единица измерения' },
] as const;

export type StorageSearch = CrudFilter<(typeof storageSearchFields)[number]['value']>;

export const columnLabels = {
  name: 'Наименование',
  brand: 'Бренд',
  category: 'Категория',
  productType: 'Тип товара',
  unitsOfMeasurement: 'Ед. изм.',
  actualBalance: 'Фактический остаток',
  unitCost: 'Себестоимость за единицу',
} satisfies Record<Exclude<keyof StoragePage['data'][number], 'id'>, string>;

export type CatalogField = 'unitsOfMeasurement' | 'brand' | 'category' | 'productType';
