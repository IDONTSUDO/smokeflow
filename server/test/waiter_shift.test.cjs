// Запуск из server: node -r tsx/cjs --test test/waiter_shift.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");
const { execFileSync } = require("node:child_process");
const { PrismaClient } = require("@prisma/client");
const express = require("express");
const jwt = require("jsonwebtoken");
require("dotenv/config");
require("reflect-metadata");

test("Смена, общий расход, повтор запроса, гости и закрытие", async t => {
  const schema = "shift_test_" + randomUUID().replaceAll("-", "");
  const url = new URL(process.env.DATABASE_URL);
  assert.equal(url.hostname, "localhost");
  url.searchParams.set("schema", schema);
  process.env.DATABASE_URL = url.href;
  process.env.USER_JWT_SECRET = randomUUID();
  const db = new PrismaClient();
  const ddl = execFileSync("node_modules/.bin/prisma", ["migrate", "diff", "--from-empty",
    "--to-schema-datamodel", "prisma/schema.prisma", "--script"], { encoding: "utf8" });
  await db.$executeRawUnsafe(`CREATE SCHEMA "${schema}"`);
  t.after(async () => {
    await db.$executeRawUnsafe(`DROP SCHEMA "${schema}" CASCADE`);
    await db.$disconnect();
  });
  for (const sql of ddl.replaceAll('"public"', '"' + schema + '"').split(";")) {
    if (sql.trim()) await db.$executeRawUnsafe(sql);
  }
  await db.settings.create({ data: { scope: "global", revision: 1, building: {
    floorCount: 1, floors: { 1: [{ kind: "table", id: "a", number: 1, center: { x: 10, y: 10 } },
      { kind: "seat", id: "s", center: { x: 30, y: 10 } }] },
  } } });
  await db.client.createMany({ data: [{ fullName: "A" }, { fullName: "B" }] });
  await db.storage.create({ data: { name: "Товар", currentBalance: 4, actualBalance: 4, unitsOfMeasurement: "л", unitCost: 1 } });
  await db.recipe.create({ data: { name: "Рецепт", components: { create: [{ storageId: 1, quantity: "0.75" }] } } });
  require("../src/core/extensions/extensions").extensions();
  const { WaiterShiftFeature } = require("../src/features/waiter_shift/waiter_shift");
  const { StorageFeature } = require("../src/features/storage/storage");
  const app = express();
  app.use(express.json(), (await new StorageFeature().call()).router, (await new WaiterShiftFeature().call()).router);
  const server = app.listen(0, "127.0.0.1");
  await new Promise(resolve => server.once("listening", resolve));
  t.after(() => server.close());
  const token = jwt.sign({ userId: 1 }, process.env.USER_JWT_SECRET);
  const send = async (path = "", body, status = 200) => {
    const response = await fetch("http://127.0.0.1:" + server.address().port + (path.endsWith("/storage") ? path : "/waiter-shift" + path), {
      method: !body ? "GET" : path === "/guests" || path === "/edit/storage" ? "PUT" : "POST",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
    const data = await response.json();
    assert.equal(response.status, status, path + JSON.stringify(data));
    return data;
  };
  await t.test("Дробная себестоимость и корректировка остатка", async () => {
    const fields = { name: "Сок", unitsOfMeasurement: "л", productType: "Напитки", unitCost: 12.3456 };
    const item = await send("/create/new/storage", { ...fields, initialBalance: 5 });
    assert.equal(item.unitCost, 12.3456);
    const edit = { ...fields, id: item.id, productType: "", actualBalance: 4.25, previousBalance: 5, unitCost: 0.000001 };
    const updated = await send("/edit/storage", edit);
    assert.equal(updated.productType, null);
    assert.equal(updated.unitCost, 0.000001);
    assert.equal(Number(updated.actualBalance), 4.25);
    await send("/edit/storage", { ...edit, unitCost: -1 }, 400);
    await send("/edit/storage", { ...edit, actualBalance: 3 }, 409);
    const renamed = await send("/edit/storage", { ...edit, name: "Сок яблочный", actualBalance: 5 });
    assert.equal(renamed.name, "Сок яблочный");
    assert.equal(Number(renamed.actualBalance), 4.25);
  });
  const table = { floor: 1, tableId: "a" };
  const { id: visitId } = await send("/occupy", table);
  assert.deepEqual(await send("/occupy", table), { id: visitId });
  assert.ok((await send()).visits[0].remindAt);
  await send("/timer", { visitId, minutes: 0 });
  await send("/occupy", table);
  assert.equal((await send("/visits")).visits[0].remindAt, null);
  await send("/create-template", { name: "  ", minutes: 5 }, 400);
  await send("/create-template", { name: "Тест", minutes: 0 }, 400);
  const preset = await send("/create-template", { name: " Угли ", minutes: 7 });
  assert.equal(preset.name, "Угли");
  assert.equal((await send("/visits")).templates[0].id, preset.id);
  await send("/timer", { visitId, minutes: 1, comment: "а".repeat(301) }, 400);
  await send("/timer", { visitId, minutes: preset.minutes, name: preset.name, comment: " Заменить " });
  await send("/delete-template?id=" + preset.id, {});
  const afterDelete = await send();
  assert.equal(afterDelete.templates.length, 0);
  assert.equal(afterDelete.visits[0].timerName, "Угли");
  assert.equal(afterDelete.visits[0].timerComment, "Заменить");
  await send("/timer", { visitId, minutes: 0 });
  assert.equal((await send()).visits[0].timerComment, null);
  await send("/timer", { visitId, minutes: 1 });
  assert.ok((await send()).visits[0].remindAt);
  const order = { visitId, requestId: randomUUID(), clientIds: [], lines: [
    { kind: "storage", id: 1, quantity: 1 }, { kind: "recipe", id: 1, quantity: 2 },
  ] };
  await send("/order", { ...order, lines: [] }, 400);
  await send("/order", { ...order, lines: [{ ...order.lines[0], seatId: "unknown" }] }, 409);
  order.lines[0].seatId = "s";
  const { id } = await send("/order", order);
  assert.deepEqual((await send()).visits[0].orders[0].bills, [
    { seatId: "s", seatNumber: 1, quantities: [1, 0] },
    { seatId: "", seatNumber: null, quantities: [0, 2] },
  ]);
  assert.deepEqual(await send("/order", order), { id });
  assert.deepEqual((await send()).visits[0].orders[0].clients, []);
  await send("/order", { ...order, requestId: randomUUID() }, 409);
  const split = { visitId, id, billRevision: 0, bills: [
    { seatId: "s", quantities: [1, 1] }, { seatId: "", quantities: [0, 1] },
  ] };
  await send("/bills", { ...split, bills: [{ seatId: "s", quantities: [1, 1] }] }, 409);
  await send("/bills", { ...split, bills: [{ seatId: "unknown", quantities: [1, 2] }] }, 409);
  await send("/bills", split);
  await send("/bills", split, 409);
  const saved = (await send()).visits[0].orders[0];
  assert.equal(saved.bills.length, 2);
  assert.equal(saved.bills[0].seatNumber, 1);
  await send("/guests", { visitId, id, clientIds: [1, 2] });
  const state = await send();
  assert.equal(state.visits[0].orders[0].clients.length, 2);
  assert.equal(Number(state.storage.find(item => item.id === 1).actualBalance), 1.5);
  await send("/guests", { visitId, id, clientIds: [] });
  await send("/close", { visitId });
  await send("/order", { ...order, requestId: randomUUID() }, 409);
  await send("/timer", { visitId, minutes: 1 }, 409);
  await send("/bills", { ...split, billRevision: 1 }, 409);
  assert.deepEqual((await send()).visits, []);
  assert.notEqual((await send("/occupy", table)).id, visitId);
});
