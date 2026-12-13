import type { RecipePage } from "./recipe_model";
import { quantityMillionths, validQuantity } from "./recipe_pricing";

const portions = new Intl.PluralRules("ru-RU");
const amount = new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 6 });

export const availability = (components: RecipePage["data"][number]["components"]) => {
  if (!components.length || components.some(({ quantity }) => !validQuantity(quantity))) {
    return { available: false, label: "Нет расчёта", missing: "Проверьте состав рецепта" };
  }

  const missing: string[] = [];
  let count = Number.MAX_SAFE_INTEGER;
  for (const { storage, quantity } of components) {
    const stock = BigInt(Math.round(Math.max(0, storage.actualBalance) * 1_000_000));
    const required = quantityMillionths(quantity);
    count = Math.min(count, Number(stock / required));
    if (stock < required) {
      const deficit = amount.format(Number(required - stock) / 1_000_000);
      missing.push(`${storage.name} — ${deficit} ${storage.unitsOfMeasurement}`);
    }
  }

  const plural = portions.select(count);
  const word = plural === "one" ? "порция" : plural === "few" ? "порции" : "порций";
  return {
    available: count > 0,
    label: count > 0 ? `Да · ${amount.format(count)} ${word}` : "Нет · 0 порций",
    missing: missing.length ? `Не хватает на порцию\n${missing.join("\n")}` : "",
  };
};

export type RecipeAvailability = ReturnType<typeof availability>;
