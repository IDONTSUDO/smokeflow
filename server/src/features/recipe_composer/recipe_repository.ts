import { PrismaClient, type Prisma } from "@prisma/client";
import { Result } from "../../core/helpers/result";
import type { RecipeComposerModel, RecipeDescriptionEditModel, RecipePriceEditModel, RecipeSearchModel } from "./recipe_model";

const db = new PrismaClient();
const pageSize = 20;

const contains = (value: string) => ({
  contains: value.replace(/[\\%_]/g, "\\$&"), mode: "insensitive" as const,
});

export const recipeRepository = {
  tags: (query: string) => Result.safe(async () =>
    await db.recipeTag.findMany({
      where: { name: contains(query) }, select: { name: true }, orderBy: { name: "asc" }, take: 20,
    }),
  ),

  updateDescription: ({ id, description }: RecipeDescriptionEditModel) => Result.safe(async () =>
    await db.recipe.update({ where: { id }, data: { description: description || null }, select: { id: true } }),
  ),

  updatePrice: ({ id, salePrice }: RecipePriceEditModel) => Result.safe(async () =>
    await db.recipe.update({ where: { id }, data: { salePrice }, select: { id: true } }),
  ),

  create: ({ name, description, salePrice, components, tags }: RecipeComposerModel) => Result.safe(async () =>
    await db.recipe.create({
      data: {
        name, description: description || null, salePrice,
        tags: {
          connectOrCreate: [...new Set((tags ?? []).map(tag => tag.trim().replace(/\s+/g, " ").toLowerCase()))]
            .map(name => ({ where: { name }, create: { name } })),
        },
        components: { create: components.map(({ storageId, quantity }) => ({ storageId, quantity })) },
      },
      select: { id: true },
    }),
  ),

  read: (page: number, search?: RecipeSearchModel) => Result.safe(async () => {
    const name = contains(search?.query ?? "");
    const where: Prisma.RecipeWhereInput | undefined = search && (search.field === "components"
      ? { components: { some: { storage: { name } } } }
      : search.field === "tags" ? { tags: { some: { name } } } : { [search.field]: name });
    const [data, totalCount] = await db.$transaction([
      db.recipe.findMany({
        where, orderBy: { id: "desc" }, skip: (page - 1) * pageSize, take: pageSize,
        include: {
          tags: { select: { name: true }, orderBy: { name: "asc" } },
          components: {
          orderBy: { storageId: "asc" },
          select: { quantity: true, storage: { select: { name: true, unitsOfMeasurement: true, unitCost: true, actualBalance: true } } },
        } },
      }),
      db.recipe.count({ where }),
    ], { isolationLevel: "RepeatableRead" });
    return { data, totalCount, totalPages: Math.ceil(totalCount / pageSize), currentPage: page };
  }),
};
