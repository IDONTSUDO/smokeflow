import { makeAutoObservable, observable } from "mobx";
import { frameFromPoints, gridSize, hitsElement, isInsideFrame, moveSelection, outlineCenter, outlinePoint, selectionBounds, snap, wallPoint } from "./settings_model";
import type { Frame, PlanElement, Point } from "./settings_model";
import { settingsRepository } from "./settings_repository";

export type PlanTool = "select" | "wall" | "tableOutline" | "seat";

type Gesture = { pointerId: number; origin: Point } & (
  | { kind: "wall"; element: Extract<PlanElement, { kind: "wall" }> }
  | { kind: "move" | "select" }
);

const historyLimit = 100;

const directions: Partial<Record<string, Point>> = {
  ArrowLeft: { x: -gridSize, y: 0 },
  ArrowRight: { x: gridSize, y: 0 },
  ArrowUp: { x: 0, y: -gridSize },
  ArrowDown: { x: 0, y: gridSize },
};

export const SettingsStore = class SettingsStore {
  elements: PlanElement[] = [];
  tool: PlanTool = "select";
  selectedIds: ReadonlySet<string> = new Set();
  preview: PlanElement[] | null = null;
  frame: Frame | null = null;
  tableOutline: Point[] = [];
  message = "";
  private past: PlanElement[][] = [];
  private future: PlanElement[][] = [];
  private removedVertices: Point[] = [];
  private gesture: Gesture | null = null;
  private nextId = 1;

  constructor(private readonly repository = settingsRepository) {
    makeAutoObservable<this, "gesture" | "nextId" | "repository" | "past" | "future" | "removedVertices">(this, {
      elements: observable.ref,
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

  init() {
    this.repository.read().fold(
      (elements) => { this.elements = elements; },
      (error) => { this.message = error; },
    );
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
    this.elements = elements;
    this.message = this.repository.save(elements).fold(
      () => "Сохранено в этом браузере",
      (error) => error,
    );
  }

  deleteSelection() {
    if (this.selectedIds.size === 0 || this.gesture) return;
    this.commit(this.elements.filter(({ id }) => !this.selectedIds.has(id)));
    this.selectedIds = new Set();
  }

  beginPointer(pointerId: number, point: Point): boolean {
    if (this.gesture) return false;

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

    if (gesture.kind === "select") {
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
