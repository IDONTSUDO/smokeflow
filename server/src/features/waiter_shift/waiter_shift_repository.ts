import { Prisma, PrismaClient } from "@prisma/client";
import { Result } from "../../core/helpers/result";
import type { BillsModel, TimerModel, OrderModel, VisitModel, WaiterShiftEditModel, WaiterShiftModel } from "./waiter_shift_model";

const db = new PrismaClient();
const idOnly = { id: true };
const guests = (ids: number[]) => ids.map(id => ({ id }));
const catalog = (tx: Prisma.TransactionClient) => tx.storage.findMany({
  select: { id: true, name: true, unitsOfMeasurement: true, actualBalance: true }, orderBy: { name: "asc" },
});
const recipes = (tx: Prisma.TransactionClient, ids?: number[]) => tx.recipe.findMany({
  where: ids ? { id: { in: ids } } : undefined, orderBy: { name: "asc" },
  select: { id: true, name: true, components: { select: { storageId: true, quantity: true } } },
});

const lockVisit = async (tx: Prisma.TransactionClient, id: number) =>
  (await tx.$queryRaw<{ id: number }[]>`SELECT id FROM "TableVisit" WHERE id = ${id} AND "closedAt" IS NULL FOR UPDATE`).length > 0;

const seatNumbers = async (tx: Prisma.TransactionClient, floor: number) => {
  const seats = await tx.$queryRaw<{ id: string }[]>`
    SELECT item->>'id' AS id FROM "Settings",
    jsonb_array_elements(building->'floors'->${String(floor)}::text) WITH ORDINALITY AS plan(item, pos)
    WHERE scope = 'global' AND item->>'kind' = 'seat' ORDER BY pos`;
  return new Map(seats.map(({ id }, index) => [id, index + 1]));
};

const activeVisits = (tx: Prisma.TransactionClient) => tx.tableVisit.findMany({
  where: { closedAt: null }, orderBy: { id: "asc" },
  select: { id: true, floor: true, tableId: true, number: true, remindAt: true, timerName: true, timerComment: true, orders: {
    orderBy: { id: "desc" }, select: { id: true, lines: true, bills: true, billRevision: true, clients: { select: idOnly } },
  } },
});

const templates = (tx: Prisma.TransactionClient) => tx.timerTemplate.findMany({ orderBy: { name: "asc" } });

export const shiftRepository = {
  visits: () => Result.safe(async () => ({ visits: await activeVisits(db), templates: await templates(db) })),
  read: () => Result.safe(async () => db.$transaction(async tx => ({
    storage: await catalog(tx),
    recipes: await recipes(tx),
    clients: await tx.client.findMany({
      select: { id: true, fullName: true, phone: true }, orderBy: { fullName: "asc" },
    }),
    visits: await activeVisits(tx), templates: await templates(tx),
  }), { isolationLevel: "RepeatableRead" })),

  occupy: ({ floor, tableId }: WaiterShiftModel) => Result.safe(async () => {
    const rows = await db.$queryRaw<{ number: number }[]>`
      SELECT (item->>'number')::int AS number FROM "Settings",
      jsonb_array_elements(building->'floors'->${String(floor)}::text) item
      WHERE scope = 'global' AND (building->>'floorCount')::int >= ${floor}
      AND item->>'kind' = 'table' AND item->>'id' = ${tableId} LIMIT 1`;
    if (!rows.length) return null;
    const activeKey = floor + ":" + tableId;
    return db.tableVisit.upsert({
      where: { activeKey }, create: { timerName: "Подойти к гостям", remindAt: new Date(Date.now() + 5 * 60000), activeKey, floor, tableId, number: rows[0].number },
      update: { number: rows[0].number }, select: idOnly,
    });
  }),

  timer: ({ visitId, minutes, name, comment }: TimerModel) => Result.safe(async () => db.tableVisit.update({
    where: { id: visitId, closedAt: null },
    data: {
      remindAt: minutes ? new Date(Date.now() + minutes * 60000) : null,
      timerName: minutes && name ? name : null,
      timerComment: minutes && comment ? comment : null,
    }, select: idOnly,
  })),

  split: ({ id, visitId, billRevision, bills }: BillsModel) => Result.safe(async () => db.$transaction(async tx => {
    if (!await lockVisit(tx, visitId)) return null;
    const order = await tx.shiftOrder.findUnique({
      where: { id, visitId, billRevision }, select: { lines: true, visit: { select: { floor: true } } },
    });
    const lines = order?.lines;
    if (!order || !Array.isArray(lines) || bills.some(bill =>
      bill.quantities.length !== lines.length || !bill.quantities.some(q => q > 0))) return null;
    if (lines.some((line, index) => !line || typeof line !== "object" || Array.isArray(line)
      || line.quantity !== bills.reduce((sum, bill) => sum + bill.quantities[index], 0))) return null;

    const numbers = await seatNumbers(tx, order.visit.floor);
    if (bills.some(bill => bill.seatId && !numbers.has(bill.seatId))) return null;
    return tx.shiftOrder.update({
      where: { id, visitId, billRevision }, select: idOnly,
      data: {
        billRevision: { increment: 1 },
        bills: bills.map(({ seatId, quantities }) => ({ seatId, quantities, seatNumber: numbers.get(seatId) ?? null })),
      },
    });
  })),

  close: ({ visitId }: VisitModel) => Result.safe(async () => db.tableVisit.update({
    where: { id: visitId, closedAt: null }, data: { closedAt: new Date(), activeKey: null, remindAt: null, timerName: null, timerComment: null }, select: idOnly,
  })),

  assign: ({ id, visitId, clientIds }: WaiterShiftEditModel) => Result.safe(async () => db.$transaction(async tx => {
    if (!await lockVisit(tx, visitId)) return null;
    return tx.shiftOrder.update({
      where: { id, visitId }, data: { clients: { set: guests(clientIds) } }, select: idOnly,
    });
  })),

  order: ({ visitId, requestId, lines, clientIds }: OrderModel, waiterId: number) =>
    Result.safe(async () => db.$transaction(async tx => {
      if (!await lockVisit(tx, visitId)) return null;
      const existing = await tx.shiftOrder.findUnique({ where: { requestId, visitId, waiterId }, select: idOnly });
      if (existing) return existing;
      const seatIds = [...new Set(lines.map(line => line.seatId ?? ""))];
      const bills: { seatId: string; seatNumber: number | null; quantities: number[] }[] = [];
      if (seatIds.some(Boolean)) {
        const visit = await tx.tableVisit.findUnique({ where: { id: visitId }, select: { floor: true } });
        if (!visit) return null;
        const numbers = await seatNumbers(tx, visit.floor);
        for (const seatId of seatIds) {
          if (seatId && !numbers.has(seatId)) return null;
          bills.push({
            seatId, seatNumber: numbers.get(seatId) ?? null,
            quantities: lines.map(line => (line.seatId ?? "") === seatId ? line.quantity : 0),
          });
        }
      }
      const menu = await recipes(tx, lines.filter(line => line.kind === "recipe").map(line => line.id));
      const required = new Map<number, Prisma.Decimal>();
      for (const line of lines) {
        const parts = line.kind === "storage" ? [{ storageId: line.id, quantity: new Prisma.Decimal(1) }]
          : menu.find(item => item.id === line.id)?.components;
        if (!parts?.length) return null;
        for (const { storageId, quantity } of parts) {
          if (!quantity.isPositive() || quantity.isZero()) return null;
          required.set(storageId, quantity.mul(line.quantity).plus(required.get(storageId) ?? 0));
        }
      }
      const stock = await tx.$queryRaw<{ id: number; name: string; unitsOfMeasurement: string; actualBalance: Prisma.Decimal }[]>`
        SELECT id, name, "unitsOfMeasurement", "actualBalance" FROM "Storage"
        WHERE id IN (${Prisma.join([...required.keys()])}) ORDER BY id FOR UPDATE`;
      if (stock.length !== required.size || stock.some(item => item.actualBalance.lt(required.get(item.id)!))) return null;
      const snapshot = lines.map(({ id, kind, quantity }) => {
        const item = stock.find(row => row.id === id);
        return { id, kind, quantity, name: kind === "storage" ? item!.name : menu.find(row => row.id === id)!.name,
          unit: kind === "storage" ? item!.unitsOfMeasurement : "порц." };
      });
      const order = await tx.shiftOrder.create({
        data: { visitId, requestId, waiterId, lines: snapshot, bills, clients: { connect: guests(clientIds) } }, select: idOnly,
      });
      for (const [id, decrement] of required) {
        await tx.storage.update({ where: { id }, data: { actualBalance: { decrement } }, select: idOnly });
      }
      return order;
    })),
};
