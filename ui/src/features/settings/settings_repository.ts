import { z } from "zod";
import { Result } from "../../core/helper/result";
import { HttpMethod, HttpRepository } from "../../core/repository/http_repository";
import { buildingPlanSchema, planSchema } from "./settings_model";
import type { BuildingPlan } from "./settings_model";

const storageKey = "smokeflow.floor-plan.v1";
const path = "/settings/floor-plan";
const readError = "Не удалось загрузить настройки из базы данных.";
const saveError = "Не удалось сохранить настройки в базе данных.";
const http = new HttpRepository();
const revisionSchema = z.object({ revision: z.number().int().positive() });
const settingsSchema = z.union([
  revisionSchema.extend({ building: buildingPlanSchema }),
  z.object({ revision: z.literal(0), building: z.null() }),
]);

type SavedSettings = z.infer<typeof settingsSchema>;
export type SettingsSaveError = { message: string; conflict: boolean };

export const settingsRepository = {
  async read(): Promise<Result<string, SavedSettings>> {
    return (await http._jsonRequest<unknown>(HttpMethod.GET, path)).fold(
      (data) => {
        const settings = settingsSchema.safeParse(data);
        return settings.success ? Result.ok<string, SavedSettings>(settings.data) : Result.error<string, SavedSettings>(readError);
      },
      () => Result.error<string, SavedSettings>(readError),
    );
  },

  readBrowserPlan(): Result<string, BuildingPlan | null> {
    return Result.safe("Не удалось прочитать локальный план.", () => {
      const raw = localStorage.getItem(storageKey);
      if (raw === null) return Result.ok<string, BuildingPlan | null>(null);
      const data: unknown = JSON.parse(raw);
      const legacy = planSchema.safeParse(data);
      if (legacy.success) return Result.ok<string, BuildingPlan | null>({ floorCount: 1, floors: { 1: legacy.data } });

      const plan = buildingPlanSchema.safeParse(data);
      return plan.success
        ? Result.ok<string, BuildingPlan | null>(plan.data)
        : Result.error<string, BuildingPlan | null>("Не удалось прочитать локальный план.");
    });
  },

  async save(building: BuildingPlan, revision: number): Promise<Result<SettingsSaveError, number>> {
    return (await http._jsonRequest<unknown>(HttpMethod.PUT, path, { building, revision })).fold(
      (data) => {
        const saved = revisionSchema.safeParse(data);
        return saved.success ? Result.ok<SettingsSaveError, number>(saved.data.revision)
          : Result.error<SettingsSaveError, number>({ message: saveError, conflict: false });
      },
      (error) => Result.error<SettingsSaveError, number>({
        message: error.status === 409
          ? "План уже изменён в другой сессии. Откройте настройки заново, чтобы загрузить актуальную версию."
          : saveError,
        conflict: error.status === 409,
      }),
    );
  },
};
