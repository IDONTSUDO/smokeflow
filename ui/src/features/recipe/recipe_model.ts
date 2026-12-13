import { z } from "zod";
import type { CrudFilter } from "../../core/store/crud_search_store";
import type { StoragePage } from "../storage/storage_model";

export const recipePageSchema = z.object({
  data: z.array(z.object({
    id: z.number().int(),
    name: z.string(),
    description: z.string().nullable(),
    tags: z.array(z.object({ name: z.string() })).transform(tags => tags.map(tag => tag.name)),
    salePrice: z.string().nullable(),
    components: z.array(z.object({
      quantity: z.string(),
      storage: z.object({ name: z.string(), unitsOfMeasurement: z.string(), unitCost: z.number(), actualBalance: z.coerce.number() }),
    })),
  })),
  totalCount: z.number().int(),
  totalPages: z.number().int(),
  currentPage: z.number().int(),
});

export type RecipePage = z.infer<typeof recipePageSchema>;
export type RecipeInput = { tags: string[]; description: string; salePrice: string | null; name: string; components: { storageId: number; quantity: string }[] };
export type StockItem = StoragePage["data"][number];
export const recipeFields = [
  { value: "name", label: "Название рецепта" },
  { value: "description", label: "Описание" },
  { value: "tags", label: "Теги" },
  { value: "components", label: "Компоненты" },
] as const;
export type RecipeFilter = CrudFilter<typeof recipeFields[number]["value"]>;
