import { makeAutoObservable, observable, runInAction } from "mobx";
import { hitsElement, selectionBounds } from "../settings/settings_model";
import type { BuildingPlan, Point } from "../settings/settings_model";
import { settingsRepository } from "../settings/settings_repository";
import { shiftRepository } from "./waiter_shift_http_repository";
import type { Bill, Command, MenuItem, Order, Shift } from "./waiter_shift_model";

const micro = (value: number) => Math.round(value * 1_000_000);
const key = (item: MenuItem) => item.kind + ":" + item.id;

export class WaiterShiftStore {
  building: BuildingPlan | null = null;
  shift: Shift | null = null;
  floor = 1;
  loading = false;
  error = "";
  visitId: number | null = null;
  editing: number | null = null;
  closing = false;
  query = "";
  guestQuery = "";
  clientIds: number[] = [];
  cart = new Map<string, { quantity: number; seatId: string }>();
  now = Date.now();
  splitting: Order | null = null;
  bills: Bill[] = [];
  private requestId = "";

  constructor(private readonly repository = shiftRepository, private readonly plans = settingsRepository) {
    makeAutoObservable<this, "repository" | "plans">(this, {
      building: observable.ref, shift: observable.ref, repository: false, plans: false,
    }, { autoBind: true });
  }

  private syncing = false;

  async refreshVisits() {
    if (!this.shift || this.loading || this.syncing) return;
    const current = this.shift;
    this.syncing = true;
    const result = await this.repository.visits();
    runInAction(() => {
      this.syncing = false;
      if (!this.loading && current === this.shift) {
        result.fold(data => this.receive({ ...current, ...data }), () => undefined);
      }
    });
  }

  async load() {
    if (this.loading) return;
    this.loading = true;
    this.error = "";
    const [plan, shift] = await Promise.all([this.plans.read(), this.repository.read()]);
    runInAction(() => {
      plan.fold(({ building }) => {
        if (!this.building || this.floor > (building?.floorCount ?? 0)) {
          this.floor = this.floorsFor(building).find(floor => building?.floors[floor]?.length) ?? 1;
        }
        this.building = building;
      }, message => { this.error = message; });
      shift.fold(data => this.receive(data), message => { this.error = message; });
      this.loading = false;
    });
  }

  private receive(data: Shift) {
    this.shift = data;
    this.tick();
    if (this.splitting && this.visit?.orders.find(o => o.id === this.splitting?.id)?.billRevision !== this.splitting.billRevision) {
      this.cancelSplit();
      this.error = "Чеки изменились. Откройте заказ заново.";
    }
    if (this.visitId && !this.visit) {
      this.dismiss();
      this.error = "Стол уже освобождён.";
    }
  }

  private floorsFor(building: BuildingPlan | null) {
    return Array.from({ length: building?.floorCount ?? 0 }, (_, i) => i + 1);
  }

  get floors() { return this.floorsFor(this.building); }
  selectFloor(floor: number) { if (this.floors.includes(floor)) this.floor = floor; }
  get elements() { return this.building?.floors[this.floor] ?? []; }
  get bounds() { return selectionBounds(this.elements, new Set(this.elements.map(element => element.id))); }
  get tables() { return this.elements.filter(element => element.kind === "table"); }
  get occupied() {
    return new Set(this.shift?.visits.filter(v => v.floor === this.floor).map(v => v.tableId));
  }
  get visit() { return this.shift?.visits.find(v => v.id === this.visitId); }

  tick() { this.now = Date.now(); }

  timerLabel(visit: Shift["visits"][number]) {
    if (!visit.remindAt) return "";
    const seconds = Math.ceil((Date.parse(visit.remindAt) - this.now) / 1000);
    const duration = Math.abs(seconds);
    const minutes = Math.floor(duration / 60);
    const clock = minutes >= 60
      ? Math.floor(minutes / 60) + ":" + String(minutes % 60).padStart(2, "0")
      : String(minutes);
    return (seconds <= 0 ? "+" : "") + clock + ":" + String(duration % 60).padStart(2, "0");
  }

  get due() {
    return this.shift?.visits.filter(v => v.remindAt && Date.parse(v.remindAt) <= this.now) ?? [];
  }

  tableStatus(id: string) {
    const visit = this.shift?.visits.find(v => v.floor === this.floor && v.tableId === id);
    return visit ? this.timerLabel(visit) || "Занят" : "Свободен";
  }

  timerName = "";
  timerComment = "";
  timerMinutes = "5";
  pendingDelete: number | null = null;

  get timerMarks() {
    return (this.shift?.visits ?? []).flatMap(v => {
      if (!v.remindAt || v.floor !== this.floor) return [];
      const table = this.tables.find(t => t.id === v.tableId);
      if (!table) return [];
      const due = Date.parse(v.remindAt) <= this.now;
      const bounds = selectionBounds([table], new Set([table.id]));
      if (!bounds) return [];
      return [{
        center: table.center, due, text: this.timerLabel(v),
        name: v.timerName || v.timerComment || "Подойти к гостям",
        width: Math.max(64, bounds.right - bounds.left - 10),
        nameY: table.center.y + (bounds.bottom - table.center.y >= 40 ? 32 : -15),
      }];
    });
  }

  timerDescription(visit: Shift["visits"][number]) {
    return [visit.timerName, visit.timerComment].filter(Boolean).join(" · ") || "Подойти к гостям";
  }

  get matchingTemplates() {
    const query = this.timerName.trim().toLowerCase();
    return this.shift?.templates.filter(t => t.name.toLowerCase().includes(query)) ?? [];
  }

  get validMinutes() {
    return /^\d+$/.test(this.timerMinutes) && Number(this.timerMinutes) >= 1 && Number(this.timerMinutes) <= 120;
  }

  get canCreateTemplate() {
    return this.validMinutes && !!this.timerName.trim() && !this.matchingTemplates.some(t =>
      t.name.toLowerCase() === this.timerName.trim().toLowerCase() && t.minutes === Number(this.timerMinutes));
  }

  setTimerName(value: string) { this.timerName = value; this.pendingDelete = null; }
  setTimerMinutes(value: string) { this.timerMinutes = value; }
  setTimerComment(value: string) { this.timerComment = value; }
  confirmDelete(id: number | null) { this.pendingDelete = id; }

  selectTemplate(template: Shift["templates"][number]) {
    this.setTimerName(template.name);
    this.timerMinutes = String(template.minutes);
  }

  createTemplate() {
    if (this.canCreateTemplate) return this.save({
      action: "create-template", name: this.timerName.trim(), minutes: Number(this.timerMinutes),
    });
  }

  deleteTemplate() {
    if (this.pendingDelete) return this.save({ action: "delete-template", id: this.pendingDelete });
  }

  timer(minutes: number) {
    if (this.visitId) return this.save({ action: "timer", visitId: this.visitId, minutes,
      name: this.timerName.trim(), comment: this.timerComment.trim() });
  }

  startTimer() {
    if (this.validMinutes) return this.timer(Number(this.timerMinutes));
  }

  private clearTimerDraft() {
    this.timerName = this.timerComment = "";
    this.timerMinutes = "5";
    this.pendingDelete = null;
  }

  get seats() {
    return this.elements.filter(e => e.kind === "seat").map((seat, index) => ({ ...seat, number: index + 1 }));
  }

  split(order: Order) {
    this.splitting = order;
    this.bills = order.bills.length
      ? order.bills.map(b => ({ seatId: b.seatId, quantities: [...b.quantities] }))
      : [{ seatId: "", quantities: order.lines.map(line => line.quantity) }];
    this.error = "";
  }

  cancelSplit() {
    this.splitting = null;
    this.bills = [];
  }

  addBill() {
    if (this.splitting && this.bills.length < 100)
      this.bills.push({ seatId: "", quantities: this.splitting.lines.map(() => 0) });
  }

  removeBill(index: number) {
    if (!index) return;
    const [removed] = this.bills.splice(index, 1);
    removed.quantities.forEach((q, i) => { this.bills[0].quantities[i] += q; });
  }

  setSeat(index: number, id: string) { this.bills[index].seatId = id; }

  allocate(index: number, line: number, value: number) {
    if (!index || !Number.isInteger(value) || value < 0) return;
    const delta = value - this.bills[index].quantities[line];
    if (delta > this.bills[0].quantities[line]) return;
    this.bills[0].quantities[line] -= delta;
    this.bills[index].quantities[line] = value;
  }

  get validBills() {
    return this.bills.length > 0 && this.bills.every(b => b.quantities.some(q => q > 0)
      && (!b.seatId || this.seats.some(s => s.id === b.seatId)));
  }

  saveBills() {
    if (!this.visitId || !this.splitting || !this.validBills) return;
    return this.save({ action: "bills", visitId: this.visitId, id: this.splitting.id,
      billRevision: this.splitting.billRevision, bills: this.bills });
  }

  receipts(order: Order) {
    return order.bills.map(bill => ({
      seat: this.seats.find(s => s.id === bill.seatId)?.number ?? bill.seatNumber,
      lines: order.lines.map((line, i) => ({ ...line, quantity: bill.quantities[i] })).filter(line => line.quantity),
    }));
  }

  hit(point: Point) {
    const table = [...this.tables].reverse().find(item => hitsElement(point, item));
    if (table) void this.open(table.id);
  }

  openReminder(visit: Shift["visits"][number]) {
    this.floor = visit.floor;
    return this.open(visit.tableId);
  }

  open(tableId: string) {
    if (!this.shift || this.loading) return;
    const visit = this.shift.visits.find(v => v.floor === this.floor && v.tableId === tableId);
    if (visit) {
      this.visitId = visit.id;
      return this.load();
    }
    return this.save({ action: "occupy", floor: this.floor, tableId });
  }

  private resetDraft() {
    this.cancelSplit();
    this.cart.clear();
    this.query = this.guestQuery = this.requestId = "";
    this.clientIds = [];
    this.editing = null;
    this.closing = false;
  }

  dismiss() {
    this.resetDraft();
    this.clearTimerDraft();
    this.visitId = null;
    this.error = "";
  }

  setQuery(value: string) { this.query = value; }
  setGuestQuery(value: string) { this.guestQuery = value; }
  setClosing(value: boolean) { this.closing = value; }

  get menu(): MenuItem[] {
    if (!this.shift) return [];
    return [
      ...this.shift.recipes.map(item => ({ ...item, kind: "recipe" as const, unit: "порц." })),
      ...this.shift.storage.map(({ id, name, unitsOfMeasurement }) => ({
        id, name, kind: "storage" as const, unit: unitsOfMeasurement, components: [{ storageId: id, quantity: 1 }],
      })),
    ];
  }

  get lines() {
    return this.menu.filter(item => this.cart.has(key(item))).map(item => ({
      ...item, ...this.cart.get(key(item))!,
    }));
  }

  get remaining() {
    const stock = new Map(this.shift?.storage.map(item => [item.id, micro(item.actualBalance)]));
    for (const line of this.lines) {
      for (const part of line.components) {
        stock.set(part.storageId, (stock.get(part.storageId) ?? 0) - micro(part.quantity) * line.quantity);
      }
    }
    return stock;
  }

  available(item: MenuItem) {
    return item.components.length ? item.components.reduce((limit, part) =>
      Math.min(limit, Math.floor((this.remaining.get(part.storageId) ?? 0) / micro(part.quantity))), Infinity) : 0;
  }

  get matches() {
    const query = this.query.trim().toLowerCase();
    return this.menu.filter(item => item.name.toLowerCase().includes(query) && this.available(item) > 0);
  }

  setLineSeat(item: MenuItem, seatId: string) {
    const line = this.cart.get(key(item));
    if (!line || (seatId && !this.seats.some(seat => seat.id === seatId))) return;
    line.seatId = seatId;
    this.requestId = "";
  }

  change(item: MenuItem, delta: 1 | -1) {
    this.setQuantity(item, (this.cart.get(key(item))?.quantity ?? 0) + delta);
  }

  setQuantity(item: MenuItem, quantity: number) {
    const previous = this.cart.get(key(item))?.quantity ?? 0;
    if (!Number.isInteger(quantity) || quantity < 0) return;
    if (quantity > previous && (quantity - previous > this.available(item) || quantity > 1000000 || (!previous && this.cart.size >= 100))) {
      this.error = "Превышен доступный остаток или лимит заказа.";
      return;
    }
    this.error = "";
    if (quantity > 0) this.cart.set(key(item), { quantity, seatId: this.cart.get(key(item))?.seatId ?? "" });
    else this.cart.delete(key(item));
    this.requestId = "";
  }

  get clients() {
    return this.shift?.clients.map(({ id, fullName, phone }) => ({
      id, label: [fullName, phone].filter(Boolean).join(" · ") || "Клиент №" + id,
    })) ?? [];
  }

  get visibleClients() {
    return this.clients.filter(c => this.clientIds.includes(c.id) || c.label.toLowerCase().includes(this.guestQuery.trim().toLowerCase()));
  }

  guestNames(order: Order) {
    return this.clients.filter(c => order.clients.some(guest => guest.id === c.id)).map(c => c.label).join(", ") || "Неизвестные гости";
  }

  toggleGuest(id: number) {
    this.clientIds = this.clientIds.includes(id) ? this.clientIds.filter(value => value !== id) : [...this.clientIds, id];
    this.requestId = "";
  }

  edit(order?: Order) {
    this.editing = order?.id ?? null;
    this.clientIds = order?.clients.map(c => c.id) ?? [];
    this.guestQuery = "";
  }

  submit() {
    if (!this.visitId) return;
    const guests = { visitId: this.visitId, clientIds: [...this.clientIds] };
    if (this.editing) return this.save({ action: "guests", id: this.editing, ...guests });
    if (!this.lines.length || this.lines.length !== this.cart.size || [...this.remaining.values()].some(value => value < 0)) {
      this.error = "Проверьте состав заказа и остатки.";
      return;
    }
    this.requestId ||= this.repository.requestId().getOrNull() ?? "";
    if (!this.requestId) {
      this.error = "Не удалось создать номер запроса. Откройте приложение по HTTPS или на localhost.";
      return;
    }
    return this.save({ action: "order", requestId: this.requestId, ...guests,
      lines: this.lines.map(({ kind, id, quantity, seatId }) => ({ kind, id, quantity, seatId })) });
  }

  close() {
    if (this.visitId) return this.save({ action: "close", visitId: this.visitId });
  }

  private async save(command: Command) {
    if (this.loading) return;
    this.loading = true;
    this.error = "";
    const result = await this.repository.save(command);
    runInAction(() => result.fold(id => {
      if (command.action === "occupy") this.visitId = id;
      if (command.action === "timer") this.clearTimerDraft();
      if (command.action === "delete-template") this.setTimerName("");
      if (command.action === "bills") this.cancelSplit();
      if (command.action === "close") this.dismiss();
      if (command.action === "order" || command.action === "guests") this.resetDraft();
    }, message => { this.error = message; }));
    const refreshed = await this.repository.read();
    runInAction(() => {
      refreshed.fold(data => this.receive(data), message => {
        this.shift = null;
        this.error ||= message;
      });
      this.loading = false;
    });
  }
}
