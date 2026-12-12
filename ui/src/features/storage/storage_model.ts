import { z } from 'zod';

export const storageItemSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  unitsOfMeasurement: z.string(),
  currentBalance: z.number(),
  actualBalance: z.number(),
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
  { key: 'unitsOfMeasurement', label: 'Единица измерения', maxLength: 50 },
  { key: 'initialBalance', label: 'Начальный остаток', maxLength: 10 },
  { key: 'unitCost', label: 'Себестоимость за единицу', maxLength: 10 },
] as const;

export type StorageDraft = Record<(typeof storageFields)[number]['key'], string>;
export type StorageInput = Omit<StorageDraft, 'initialBalance' | 'unitCost'> & {
  initialBalance: number;
  unitCost: number;
};
export type StoragePage = z.infer<typeof storagePageSchema>;

export const storageSearchFields = [
  { value: 'name', label: 'Наименование' },
  { value: 'unitsOfMeasurement', label: 'Единица измерения' },
] as const;

export type StorageSearch = {
  field: (typeof storageSearchFields)[number]['value'];
  query: string;
};

export const columnLabels = {
  name: 'Наименование',
  unitsOfMeasurement: 'Ед. изм.',
  currentBalance: 'Учётный остаток',
  actualBalance: 'Фактический остаток',
  unitCost: 'Себестоимость за единицу',
} satisfies Record<Exclude<keyof StoragePage['data'][number], 'id'>, string>;
