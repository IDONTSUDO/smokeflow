import { gridSize, seatRadius, tableHeight, tableWidth } from "./settings_model";
import type { Frame, PlanElement, Point } from "./settings_model";

export const drawFloorPlan = (
  context: CanvasRenderingContext2D,
  bounds: Frame,
  elements: PlanElement[],
  selectedIds: ReadonlySet<string>,
  frame: Frame | null,
  selectionFrame: Frame | null,
  tableOutline: Point[],
  occupied?: ReadonlySet<string>,
) => {
  const { left, top, right, bottom } = bounds;
  context.fillStyle = "#fbfcfe";
  context.fillRect(left, top, right - left, bottom - top);
  context.strokeStyle = "#e3eaf2";
  context.lineWidth = 1;
  context.beginPath();
  for (let x = Math.ceil(left / gridSize) * gridSize; x <= right; x += gridSize) {
    context.moveTo(x, top);
    context.lineTo(x, bottom);
  }
  for (let y = Math.ceil(top / gridSize) * gridSize; y <= bottom; y += gridSize) {
    context.moveTo(left, y);
    context.lineTo(right, y);
  }
  context.stroke();

  for (const element of elements) {
    drawElement(context, element, selectedIds.has(element.id), occupied?.has(element.id));
  }
  if (tableOutline.length > 0) {
    context.beginPath();
    traceOutline(context, tableOutline);
    context.strokeStyle = "#2563eb";
    context.lineWidth = 2;
    context.stroke();
    context.fillStyle = "#2563eb";
    for (const point of tableOutline) {
      context.beginPath();
      context.arc(point.x, point.y, 3.5, 0, 2 * Math.PI);
      context.fill();
    }
  }
  if (selectionFrame) {
    const { left, top, right, bottom } = selectionFrame;
    context.strokeStyle = "#2563eb";
    context.lineWidth = 1.5;
    context.strokeRect(left, top, right - left, bottom - top);
  }
  if (frame) {
    const { left, top, right, bottom } = frame;
    context.save();
    context.fillStyle = "rgba(37, 99, 235, 0.1)";
    context.strokeStyle = "#2563eb";
    context.lineWidth = 1.5;
    context.setLineDash([6, 4]);
    context.fillRect(left, top, right - left, bottom - top);
    context.strokeRect(left, top, right - left, bottom - top);
    context.restore();
  }
};

function traceOutline(context: CanvasRenderingContext2D, [first, ...rest]: Point[]) {
  if (!first) return;
  context.moveTo(first.x, first.y);
  for (const point of rest) context.lineTo(point.x, point.y);
}

function drawElement(context: CanvasRenderingContext2D, element: PlanElement, selected: boolean, occupied = false) {
  context.beginPath();
  context.lineWidth = selected ? 3 : 1.5;
  context.strokeStyle = selected ? "#2563eb" : "#657995";
  if (element.kind === "wall") {
    context.strokeStyle = selected ? "#2563eb" : "#24334a";
    context.lineWidth = 7;
    context.lineCap = "round";
    context.moveTo(element.start.x, element.start.y);
    context.lineTo(element.end.x, element.end.y);
    context.stroke();
    return;
  }
  const { x, y } = element.center;
  if (element.kind === "seat") {
    context.fillStyle = "#fef3c7";
    context.arc(x, y, seatRadius, 0, 2 * Math.PI);
  } else {
    context.fillStyle = occupied ? "#fed7aa" : "#dbeafe";
    if (element.outline) {
      traceOutline(context, element.outline);
      context.closePath();
    } else {
      context.roundRect(x - tableWidth / 2, y - tableHeight / 2, tableWidth, tableHeight, 8);
    }
  }
  context.fill("evenodd");
  context.stroke();
  if (element.kind === "table") {
    context.fillStyle = "#24334a";
    context.font = "600 14px Manrope, sans-serif";
    context.textAlign = "center";
    context.textBaseline = "middle";
    context.fillText(`Стол ${element.number}`, x, y);
  }
}
