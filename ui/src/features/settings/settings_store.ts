import { makeAutoObservable, observable, runInAction } from "mobx";
import { frameFromPoints, gridSize, hitsElement, isInsideFrame, maxFloors, moveSelection, outlineCenter, outlinePoint, planHeight, planWidth, selectionBounds, snap, wallPoint } from "./settings_model";
import type { BuildingPlan, Frame, PlanElement, Point } from "./settings_model";
import { settingsRepository } from "./settings_repository";
import type { SettingsSaveError } from "./settings_repository";

export type PlanTool = "select" | "pan" | "wall" | "tableOutline" | "seat";

type Gesture = { pointerId: number; origin: Point } & (
  | { kind: "wall"; element: Extract<PlanElement, { kind: "wall" }> }
  | { kind: "move" | "select" }
  | { kind: "pan"; center: Point }
);

const historyLimit = 100;
const minZoom = 50;
const maxZoom = 300;
const zoomStep = 25;
const initialCenter = { x: planWidth / 2, y: planHeight / 2 };
const emptyFloor: PlanElement[] = [];

type FloorHistory = { past: PlanElement[][]; future: PlanElement[][] };

const directions: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -gridSize, y: 0 },
  ArrowRight: { x: gridSize, y: 0 },
  ArrowUp: { x: 0, y: -gridSize },
  ArrowDown: { x: 0, y: gridSize },
};

export const SettingsStore = class SettingsStore {
  private building: BuildingPlan = { floorCount: 1, floors: {} };
  activeFloor = 1;
  zoom = 100;
  viewCenter: Point = initialCenter;
  floorCountInput = "1";
  floorCountError = "";
  private floorHistories = new Map<number, FloorHistory>();
  tool: PlanTool = "select";
  selectedIds: ReadonlySet<string> = new Set();
  preview: PlanElement[] | null = null;
  frame: Frame | null = null;
  tableOutline: Point[] = [];
  message = "";
  ready = false;
  loading = false;
  saving = false;
  saveError: SettingsSaveError | null = null;
  private revision = 0;
  private pending: BuildingPlan | null = null;
  private browserPlan: BuildingPlan | null = null;
  private past: PlanElement[][] = [];
  private future: PlanElement[][] = [];
  private removedVertices: Point[] = [];
  private gesture: Gesture | null = null;
  private nextId = 1;

  constructor(private readonly repository = settingsRepository) {
    makeAutoObservable<this, "gesture" | "nextId" | "repository" | "past" | "future" | "removedVertices" | "building" | "floorHistories" | "pending" | "browserPlan" | "revision">(this, {
      building: observable.ref,
      pending: false,
      browserPlan: observable.ref,
      revision: false,
      viewCenter: observable.ref,
      floorHistories: false,
      preview: observable.ref,
      selectedIds: observable.ref,
      frame: observable.ref,
      tableOutline: observable.ref,
      gesture: observable.ref,
      past: observable.shallow,
      future: observable.shallow,
      removedVertices: observable.shallow,
      nextId: false,
      repository: false,
    }, { autoBind: true });
  }

  async init() {
    if (this.ready || this.loading) return;
    this.loading = true;
    this.message = "Загружаем настройки…";
    const result = await this.repository.read();
    runInAction(() => {
      this.loading = false;
      result.fold(
        ({ building, revision }) => {
          this.revision = revision;
          this.message = "";
          if (building) {
            this.building = building;
            this.floorCountInput = String(building.floorCount);
          } else {
            this.repository.readBrowserPlan().fold(
              (plan) => { this.browserPlan = plan; },
              (error) => { this.message = error; },
            );
          }
          this.ready = true;
        },
        (error) => { this.message = error; },
      );
    });
  }

  get canImportBrowserPlan() {
    return this.browserPlan !== null;
  }

  importBrowserPlan() {
    if (!this.browserPlan) return;
    const plan = this.browserPlan;
    this.floorCountInput = String(plan.floorCount);
    this.persist(plan);
  }

  get elements() {
    return this.building.floors[this.activeFloor] ?? emptyFloor;
  }

  get floorCount() {
    return this.building.floorCount;
  }

  setFloorCountInput(value: string) {
    this.floorCountInput = value;
    this.floorCountError = "";
  }

  applyFloorCount() {
    const floorCount = Number(this.floorCountInput);
    if (!Number.isInteger(floorCount) || floorCount < 1 || floorCount > maxFloors) {
      this.floorCountError = `Введите целое число от 1 до ${maxFloors}.`;
      return;
    }
    this.floorCountInput = String(floorCount);
    this.floorCountError = "";
    if (floorCount === this.floorCount) return;

    if (this.activeFloor > floorCount) this.selectFloor(floorCount);
    this.persist({ ...this.building, floorCount });
  }

  selectFloor(floor: number) {
    if (!Number.isInteger(floor) || floor < 1 || floor > this.floorCount || floor === this.activeFloor) return;
    if (this.gesture) this.cancelPointer(this.gesture.pointerId);
    this.setTool("select");
    this.selectedIds = new Set();

    this.floorHistories.set(this.activeFloor, { past: [...this.past], future: [...this.future] });
    const history = this.floorHistories.get(floor);
    this.past = history?.past ?? [];
    this.future = history?.future ?? [];
    this.activeFloor = floor;
  }

  get canZoomOut() {
    return !this.gesture && this.zoom > minZoom;
  }

  get canZoomIn() {
    return !this.gesture && this.zoom < maxZoom;
  }

  changeZoom(action: "out" | "in" | "reset", anchor = this.viewCenter) {
    if (this.gesture) return;
    const zoom = action === "reset" ? 100
      : Math.max(minZoom, Math.min(maxZoom, this.zoom + (action === "in" ? zoomStep : -zoomStep)));
    if (zoom === this.zoom) return;
    const ratio = this.zoom / zoom;
    this.viewCenter = {
      x: anchor.x + (this.viewCenter.x - anchor.x) * ratio,
      y: anchor.y + (this.viewCenter.y - anchor.y) * ratio,
    };
    this.zoom = zoom;
  }

  get isPanning() {
    return this.gesture?.kind === "pan";
  }

  centerView() {
    if (!this.gesture) this.viewCenter = initialCenter;
  }

  get tableCount() {
    return this.elements.filter(({ kind }) => kind === "table").length;
  }

  get seatCount() {
    return this.elements.filter(({ kind }) => kind === "seat").length;
  }

  get visibleElements() {
    return this.preview ?? this.elements;
  }

  get selectionFrame() {
    return this.tool === "select" && !this.frame ? selectionBounds(this.visibleElements, this.selectedIds) : null;
  }

  get highlightedIds(): ReadonlySet<string> {
    if (this.frame) return this.idsInFrame(this.frame);
    const draft = this.preview?.at(-1);
    return draft && this.gesture?.kind === "wall" ? new Set([draft.id]) : this.selectedIds;
  }

  private idsInFrame(frame: Frame): ReadonlySet<string> {
    return new Set(this.elements.filter((element) => isInsideFrame(element, frame)).map(({ id }) => id));
  }

  setTool(tool: PlanTool) {
    if (this.gesture) return;
    if (this.tool !== tool) {
      this.tableOutline = [];
      this.removedVertices = [];
    }
    this.tool = tool;
  }

  private get nextTableNumber() {
    return this.elements.reduce((max, item) => item.kind === "table" ? Math.max(max, item.number) : max, 0) + 1;
  }

  get canFinishTableOutline() {
    return outlineCenter(this.tableOutline) !== null;
  }

  finishTableOutline() {
    const center = outlineCenter(this.tableOutline);
    if (this.tool !== "tableOutline" || !center) return;
    const id = this.newId();
    this.commit([...this.elements, { kind: "table", id, center, number: this.nextTableNumber, outline: this.tableOutline }]);
    this.selectedIds = new Set([id]);
    this.setTool("select");
  }

  private newId() {
    let id = String(this.nextId++);
    while (this.elements.some((element) => element.id === id)) id = String(this.nextId++);
    return id;
  }

  private get editingOutline() {
    return this.tool === "tableOutline" && (this.tableOutline.length > 0 || this.removedVertices.length > 0);
  }

  get canUndo() {
    return !this.gesture && (this.editingOutline ? this.tableOutline.length > 0 : this.past.length > 0);
  }

  get canRedo() {
    return !this.gesture && (this.editingOutline ? this.removedVertices.length > 0 : this.future.length > 0);
  }

  undo() {
    if (!this.canUndo) return;
    if (this.editingOutline) {
      const vertex = this.tableOutline.at(-1);
      if (vertex) this.removedVertices.push(vertex);
      this.tableOutline = this.tableOutline.slice(0, -1);
      return;
    }
    const previous = this.past.pop();
    if (!previous) return;
    this.future.push(this.elements);
    this.restore(previous);
  }

  redo() {
    if (!this.canRedo) return;
    if (this.editingOutline) {
      const vertex = this.removedVertices.pop();
      if (vertex) this.tableOutline = [...this.tableOutline, vertex];
      return;
    }
    const next = this.future.pop();
    if (!next) return;
    this.past.push(this.elements);
    this.restore(next);
  }

  private restore(elements: PlanElement[]) {
    const ids = new Set(elements.map(({ id }) => id));
    this.selectedIds = new Set([...this.selectedIds].filter((id) => ids.has(id)));
    this.save(elements);
  }

  private commit(elements: PlanElement[]) {
    this.past.push(this.elements);
    if (this.past.length > historyLimit) this.past.shift();
    this.future = [];
    this.save(elements);
  }

  private save(elements: PlanElement[]) {
    this.persist({ ...this.building, floors: { ...this.building.floors, [this.activeFloor]: elements } });
  }

  private persist(building: BuildingPlan) {
    this.building = building;
    this.browserPlan = null;
    this.pending = building;
    if (!this.saveError) void this.flush();
  }

  retrySave() {
    if (!this.saveError || this.saveError.conflict) return;
    this.saveError = null;
    void this.flush();
  }

  private async flush() {
    if (this.saving || !this.pending) return;
    this.saving = true;
    this.message = "Сохраняем настройки…";
    while (this.pending) {
      const building = this.pending;
      this.pending = null;
      const result = await this.repository.save(building, this.revision);
      const saved = runInAction(() => result.fold(
        (revision) => {
          this.revision = revision;
          return true;
        },
        (error) => {
          this.pending ??= building;
          this.saveError = error;
          this.message = error.message;
          this.saving = false;
          return false;
        },
      ));
      if (!saved) return;
    }
    runInAction(() => {
      this.saving = false;
      this.message = "Сохранено в базе данных";
    });
  }

  deleteSelection() {
    if (this.selectedIds.size === 0 || this.gesture) return;
    this.commit(this.elements.filter(({ id }) => !this.selectedIds.has(id)));
    this.selectedIds = new Set();
  }

  beginPointer(pointerId: number, point: Point): boolean {
    if (this.gesture) return false;

    if (this.tool === "pan") {
      this.gesture = { kind: "pan", pointerId, origin: point, center: this.viewCenter };
      return true;
    }

    if (this.tool === "tableOutline") {
      const vertex = outlinePoint(point);
      const last = this.tableOutline.at(-1);
      if (last?.x !== vertex.x || last.y !== vertex.y) {
        this.tableOutline = [...this.tableOutline, vertex];
        this.removedVertices = [];
      }
      return false;
    }

    if (this.tool === "seat") {
      const id = this.newId();
      this.selectedIds = new Set([id]);
      this.commit([...this.elements, { kind: "seat", id, center: wallPoint(point) }]);
      return false;
    }

    if (this.tool === "wall") {
      const start = wallPoint(point);
      this.gesture = { kind: "wall", pointerId, origin: point, element: { kind: "wall", id: this.newId(), start, end: start } };
      this.selectedIds = new Set();
      return true;
    }

    const element = [...this.elements].reverse().find((item) => hitsElement(point, item));
    const bounds = this.selectionFrame;
    const insideSelection = bounds && point.x >= bounds.left && point.x <= bounds.right
      && point.y >= bounds.top && point.y <= bounds.bottom;
    if (element && !this.selectedIds.has(element.id)) this.selectedIds = new Set([element.id]);
    this.gesture = { kind: element || insideSelection ? "move" : "select", pointerId, origin: point };
    return true;
  }

  movePointer(pointerId: number, point: Point) {
    const gesture = this.gesture;
    if (gesture?.pointerId !== pointerId) return;

    if (gesture.kind === "pan") {
      this.viewCenter = {
        x: gesture.center.x + gesture.origin.x - point.x,
        y: gesture.center.y + gesture.origin.y - point.y,
      };
    } else if (gesture.kind === "select") {
      this.frame = frameFromPoints(gesture.origin, point);
    } else if (gesture.kind === "wall") {
      this.preview = [...this.elements, { ...gesture.element, end: wallPoint(point) }];
    } else {
      this.preview = moveSelection(this.elements, this.selectedIds, snap(point.x - gesture.origin.x), snap(point.y - gesture.origin.y));
    }
  }

  cancelPointer(pointerId: number) {
    if (this.gesture?.pointerId !== pointerId) return;
    this.gesture = null;
    this.preview = null;
    this.frame = null;
  }

  finishPointer(pointerId: number, point: Point) {
    const gesture = this.gesture;
    if (gesture?.pointerId !== pointerId) return;
    this.movePointer(pointerId, point);
    const { frame, preview } = this;
    this.cancelPointer(pointerId);

    if (frame) {
      this.selectedIds = frame.left === frame.right && frame.top === frame.bottom ? new Set() : this.idsInFrame(frame);
    } else if (gesture.kind === "wall") {
      const wall = preview?.at(-1);
      if (preview && wall?.kind === "wall" && (wall.start.x !== wall.end.x || wall.start.y !== wall.end.y)) {
        this.commit(preview);
        this.selectedIds = new Set([wall.id]);
      }
    } else if (preview && preview !== this.elements) {
      this.commit(preview);
    }
  }

  handleKey(key: string): boolean {
    if (key === "Escape") {
      if (this.gesture) {
        this.cancelPointer(this.gesture.pointerId);
        return true;
      }
      this.selectedIds = new Set();
      this.setTool("select");
      return true;
    }
    if (this.tool === "tableOutline" && key === "Enter") {
      this.finishTableOutline();
      return true;
    }
    if (this.gesture || this.selectedIds.size === 0) return false;
    if (key === "Delete" || key === "Backspace") {
      this.deleteSelection();
      return true;
    }
    const delta = directions[key];
    if (!delta) return false;
    const moved = moveSelection(this.elements, this.selectedIds, delta.x, delta.y);
    if (moved !== this.elements) this.commit(moved);
    return true;
  }
};
