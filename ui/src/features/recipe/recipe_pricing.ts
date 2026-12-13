const money = new Intl.NumberFormat("ru-RU", { style: "currency", currency: "RUB" });
const percent = new Intl.NumberFormat("ru-RU", { style: "percent", maximumFractionDigits: 2 });

export const normalizeDecimal = (value: string) => value.trim().replace(",", ".");
export const validQuantity = (quantity: string) =>
  /^\d{1,10}(?:\.\d{1,6})?$/.test(quantity) && Number(quantity) > 0;
export const validPrice = (price: string) => /^\d{1,10}(?:\.\d{1,2})?$/.test(price);
export const rubles = (value: number) => money.format(value);

export const quantityMillionths = (quantity: string) => {
  const [whole, fraction = ""] = quantity.split(".");
  return BigInt(whole + fraction.padEnd(6, "0"));
};

type CostLine = { quantity: string; unitCost: number };

export const calculatePricing = (price: string | null, lines: CostLine[]) => {
  const hasCost = lines.length > 0 && lines.every(line => validQuantity(line.quantity));
  // Суммируем расход в миллионных долях единицы и округляем итог до копеек один раз.
  const cost = hasCost ? Number((lines.reduce((sum, { quantity, unitCost }) => {
    const amount = quantityMillionths(quantity);
    return sum + amount * BigInt(Math.round(unitCost * 1_000_000));
  }, 0n) + 5_000_000_000n) / 10_000_000_000n) : null;
  const sale = price && validPrice(price) ? Math.round(Number(price) * 100) : null;
  const difference = sale === null || cost === null ? null : sale - cost;
  const status = difference === null ? "" : difference > 0 ? "В плюсе" : difference < 0 ? "В минусе" : "В ноль";
  return {
    salePrice: sale === null ? "Указать цену" : rubles(sale / 100),
    cost: cost === null ? "—" : rubles(cost / 100),
    margin: difference !== null && sale ? percent.format(difference / sale) : "—",
    result: {
      text: difference === null ? "—" : `${status} · ${difference > 0 ? "+" : ""}${rubles(difference / 100)}`,
      sign: Math.sign(difference ?? 0),
    },
  };
};

export type RecipeResult = ReturnType<typeof calculatePricing>["result"];
