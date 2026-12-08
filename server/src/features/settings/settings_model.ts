import type { Prisma } from "@prisma/client";
import { IsInt, Max, Min, ValidateBy } from "class-validator";

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const isPoint = (value: unknown): boolean =>
  isRecord(value) && Number.isFinite(value.x) && Number.isFinite(value.y);

const isPlanElement = (value: unknown): boolean => {
  if (!isRecord(value) || typeof value.id !== "string" || !value.id) return false;
  if (value.kind === "wall") return isPoint(value.start) && isPoint(value.end);
  if (!isPoint(value.center)) return false;
  if (value.kind === "seat") return true;
  return value.kind === "table" && typeof value.number === "number" && Number.isInteger(value.number) && value.number > 0
    && (value.outline === undefined || (Array.isArray(value.outline) && value.outline.length >= 3 && value.outline.every(isPoint)));
};

const isBuildingPlan = (value: unknown): value is Prisma.InputJsonObject => {
  if (!isRecord(value) || typeof value.floorCount !== "number" || !Number.isInteger(value.floorCount)
    || value.floorCount < 1 || value.floorCount > 100 || !isRecord(value.floors)) return false;
  return Object.entries(value.floors).every(([floor, plan]) =>
    /^(?:[1-9][0-9]?|100)$/.test(floor) && Array.isArray(plan) && plan.every(isPlanElement));
};

export class SettingsModel {
  @IsInt()
  @Min(0)
  @Max(2147483646)
  revision!: number;

  @ValidateBy(
    { name: "isBuildingPlan", validator: { validate: isBuildingPlan } },
    { message: "Некорректные данные плана зала." },
  )
  building!: Prisma.InputJsonObject;
}
