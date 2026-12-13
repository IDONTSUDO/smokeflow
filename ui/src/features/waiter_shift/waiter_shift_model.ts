import { z } from "zod";

const id = z.number().int().positive();
const amount = z.coerce.number().finite();
const item = z.object({ id, name: z.string() });
const line = item.extend({
  kind: z.enum(["storage", "recipe"]), quantity: id, unit: z.string(),
});
const bill = z.object({ seatId: z.string(), quantities: z.array(z.number().int().nonnegative()), seatNumber: id.nullable() });
export type Bill = Omit<z.infer<typeof bill>, "seatNumber">;
const order = z.object({ id, bills: bill.array(), billRevision: z.number().int(), lines: z.array(line), clients: z.array(z.object({ id })) });

export const shiftSchema = z.object({
  storage: z.array(item.extend({ actualBalance: amount, unitsOfMeasurement: z.string() })),
  recipes: z.array(item.extend({
    components: z.array(z.object({ storageId: id, quantity: amount.positive() })),
  })),
  clients: z.array(z.object({ id, fullName: z.string().nullable(), phone: z.string().nullable() })),
  templates: z.array(z.object({ id, name: z.string(), minutes: id })),
  visits: z.array(z.object({
    id, timerName: z.string().nullable(), timerComment: z.string().nullable(), remindAt: z.string().nullable(), floor: id, number: id, tableId: z.string(), orders: z.array(order),
  })),
});

export type Shift = z.infer<typeof shiftSchema>;
export type Order = z.infer<typeof order>;
export type Line = z.infer<typeof line>;
export type MenuItem = Omit<Line, "quantity"> & { components: Shift["recipes"][number]["components"] };
export type Command =
  | { action: "bills"; visitId: number; id: number; billRevision: number; bills: Bill[] }
  | { action: "timer"; visitId: number; minutes: number; name: string; comment: string }
  | { action: "create-template"; name: string; minutes: number }
  | { action: "delete-template"; id: number }
  | { action: "occupy"; floor: number; tableId: string }
  | { action: "close"; visitId: number }
  | { action: "guests"; visitId: number; id: number; clientIds: number[] }
  | { action: "order"; visitId: number; requestId: string; lines: (Pick<Line, "id" | "kind" | "quantity"> & { seatId: string })[]; clientIds: number[] };
