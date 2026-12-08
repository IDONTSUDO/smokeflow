import { z } from "zod";

export const planWidth = 1000;
export const planHeight = 600;
export const gridSize = 20;
const margin = 20;
export const tableWidth = 80;
export const tableHeight = 48;
export const seatRadius = 11;

const pointSchema = z.object({ x: z.number(), y: z.number() });
const elementSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("wall"), id: z.string(), start: pointSchema, end: pointSchema }),
  z.object({ kind: z.literal("table"), id: z.string(), center: pointSchema, number: z.number().int().positive(), outline: z.array(pointSchema).min(3).optional() }),
  z.object({ kind: z.literal("seat"), id: z.string(), center: pointSchema }),
]);
export const planSchema = z.array(elementSchema);

export type Point = z.infer<typeof pointSchema>;
export type PlanElement = z.infer<typeof elementSchema>;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(value, max));
};

export const snap = (value: number) => {
  return Math.round(value / gridSize) * gridSize;
};

export type Frame = { left: number; top: number; right: number; bottom: number };

export const frameFromPoints = (start: Point, end: Point): Frame => ({
  left: Math.min(start.x, end.x),
  top: Math.min(start.y, end.y),
  right: Math.max(start.x, end.x),
  bottom: Math.max(start.y, end.y),
});

const outlineBounds = (outline: Point[]): Frame => outline.reduce(
  (frame, point) => ({
    left: Math.min(frame.left, point.x),
    top: Math.min(frame.top, point.y),
    right: Math.max(frame.right, point.x),
    bottom: Math.max(frame.bottom, point.y),
  }),
  { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity },
);

export const outlinePoint = (point: Point): Point => ({
  x: clamp(Math.round(point.x), margin, planWidth - margin),
  y: clamp(Math.round(point.y), margin, planHeight - margin),
});

export const outlineCenter = (outline: Point[]): Point | null => {
  if (new Set(outline.map(({ x, y }) => `${x},${y}`)).size < 3) return null;
  const area = outline.reduce((sum, point, index) => {
    const next = outline[(index + 1) % outline.length];
    return sum + point.x * next.y - next.x * point.y;
  }, 0);
  if (area === 0) return null;
  const { left, top, right, bottom } = outlineBounds(outline);
  return { x: (left + right) / 2, y: (top + bottom) / 2 };
};

const elementBounds = (element: PlanElement): Frame => {
  if (element.kind === "wall") return frameFromPoints(element.start, element.end);
  if (element.kind === "table" && element.outline) return outlineBounds(element.outline);
  const halfWidth = element.kind === "table" ? tableWidth / 2 : seatRadius;
  const halfHeight = element.kind === "table" ? tableHeight / 2 : seatRadius;
  return {
    left: element.center.x - halfWidth,
    top: element.center.y - halfHeight,
    right: element.center.x + halfWidth,
    bottom: element.center.y + halfHeight,
  };
};

export const selectionBounds = (elements: PlanElement[], ids: ReadonlySet<string>): Frame | null => {
  let frame: Frame | null = null;
  for (const element of elements) {
    if (!ids.has(element.id)) continue;
    const bounds = elementBounds(element);
    frame = frame ? {
      left: Math.min(frame.left, bounds.left),
      top: Math.min(frame.top, bounds.top),
      right: Math.max(frame.right, bounds.right),
      bottom: Math.max(frame.bottom, bounds.bottom),
    } : bounds;
  }
  if (!frame) return null;
  const padding = 8;
  return { left: frame.left - padding, top: frame.top - padding, right: frame.right + padding, bottom: frame.bottom + padding };
};

export const isInsideFrame = (element: PlanElement, frame: Frame): boolean => {
  const bounds = elementBounds(element);
  return bounds.left >= frame.left && bounds.right <= frame.right
    && bounds.top >= frame.top && bounds.bottom <= frame.bottom;
};

export const moveSelection = (
  elements: PlanElement[], selectedIds: ReadonlySet<string>, dx: number, dy: number,
): PlanElement[] => {
  for (const element of elements) {
    if (!selectedIds.has(element.id)) continue;
    const bounds = elementBounds(element);
    const inset = element.kind === "seat" ? margin - seatRadius : margin;
    dx = clamp(dx, inset - bounds.left, planWidth - inset - bounds.right);
    dy = clamp(dy, inset - bounds.top, planHeight - inset - bounds.bottom);
  }
  if (dx === 0 && dy === 0) return elements;

  const shift = (point: Point): Point => ({ x: point.x + dx, y: point.y + dy });
  return elements.map((element) => {
    if (!selectedIds.has(element.id)) return element;
    if (element.kind === "wall") return { ...element, start: shift(element.start), end: shift(element.end) };
    if (element.kind === "table" && element.outline) {
      return { ...element, center: shift(element.center), outline: element.outline.map(shift) };
    }
    return { ...element, center: shift(element.center) };
  });
};

export const wallPoint = (point: Point): Point => {
  return {
    x: clamp(snap(point.x), margin, planWidth - margin),
    y: clamp(snap(point.y), margin, planHeight - margin),
  };
};

const distanceToSegment = (point: Point, start: Point, end: Point) => {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const projection = ((point.x - start.x) * dx + (point.y - start.y) * dy) / (dx * dx + dy * dy || 1);
  const t = clamp(projection, 0, 1);
  return Math.hypot(point.x - start.x - t * dx, point.y - start.y - t * dy);
};

const hitsOutline = (point: Point, outline: Point[]): boolean => {
  let inside = false;
  for (let index = 0; index < outline.length; index++) {
    const start = outline[index];
    const end = outline[(index + 1) % outline.length];
    if (distanceToSegment(point, start, end) <= 3) return true;
    if ((start.y > point.y) !== (end.y > point.y)
      && point.x < start.x + (end.x - start.x) * (point.y - start.y) / (end.y - start.y)) {
      inside = !inside;
    }
  }
  return inside;
};

export const hitsElement = (point: Point, element: PlanElement): boolean => {
  if (element.kind === "wall") return distanceToSegment(point, element.start, element.end) <= 10;
  if (element.kind === "table" && element.outline) return hitsOutline(point, element.outline);
  const dx = point.x - element.center.x;
  const dy = point.y - element.center.y;
  return element.kind === "seat"
    ? Math.hypot(dx, dy) <= seatRadius + 4
    : Math.abs(dx) <= tableWidth / 2 && Math.abs(dy) <= tableHeight / 2;
}

