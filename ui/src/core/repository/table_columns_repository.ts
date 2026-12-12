import { z } from 'zod';

import { Result } from '../helper/result';

const columnSchema = z.object({ key: z.string(), visible: z.boolean() });
export type TableColumn = z.infer<typeof columnSchema>;

const storageKey = (table: string) => `smokeflow.${table}.columns.v1`;

export const tableColumnsRepository = {
  read: (table: string) => Result.safe('Не удалось прочитать настройки колонок.', () => {
    const saved = localStorage.getItem(storageKey(table));
    if (!saved) return [];
    const parsed = columnSchema.array().safeParse(JSON.parse(saved));
    return parsed.success ? parsed.data : [];
  }),
  save: (table: string, columns: TableColumn[]) => Result.safe(
    'Не удалось сохранить настройки колонок в браузере.',
    () => localStorage.setItem(storageKey(table), JSON.stringify(columns)),
  ),
};
