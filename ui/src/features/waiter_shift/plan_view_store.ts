import { makeAutoObservable } from "mobx";
import { planHeight, planWidth, type Point } from "../settings/settings_model";

const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const midpoint = (a: Point, b: Point) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });

export class PlanViewStore {
  readonly minZoom = 0.25;
  width = planWidth;
  height = planHeight;
  zoom = 1;
  x = 0;
  y = 0;
  private pointers = new Map<number, Point>();
  private moved = false;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  resize(width: number, height: number) {
    if (!width || !height) return;
    this.x *= width / this.width;
    this.y *= height / this.height;
    this.width = width;
    this.height = height;
    this.pointers.clear();
  }

  reset() {
    this.pointers.clear();
    this.zoom = 1;
    this.x = this.y = 0;
    this.moved = false;
  }

  scale(factor: number, from = { x: this.width / 2, y: this.height / 2 }, to = from) {
    const zoom = Math.min(6, Math.max(this.minZoom, this.zoom * factor));
    const ratio = zoom / this.zoom;
    this.x = zoom < 1 ? this.width / 2 * (1 - zoom) : Math.max(this.width * (1 - zoom), Math.min(0, to.x - (from.x - this.x) * ratio));
    this.y = zoom < 1 ? this.height / 2 * (1 - zoom) : Math.max(this.height * (1 - zoom), Math.min(0, to.y - (from.y - this.y) * ratio));
    this.zoom = zoom;
  }

  down(id: number, point: Point) {
    this.pointers.set(id, point);
    this.moved = this.pointers.size > 1;
  }

  move(id: number, point: Point, threshold: number) {
    const previous = this.pointers.get(id);
    if (!previous || (!this.moved && distance(point, previous) < threshold)) return;
    this.moved = true;
    this.pointers.set(id, point);
    if (this.pointers.size > 2) return;
    const other = [...this.pointers].find(([key]) => key !== id)?.[1];
    if (!other) return this.scale(1, previous, point);
    this.scale(distance(point, other) / Math.max(1, distance(previous, other)),
      midpoint(previous, other), midpoint(point, other));
  }

  up(id: number) {
    return this.pointers.delete(id) && !this.moved && !this.pointers.size;
  }
}
