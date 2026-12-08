import { Result } from "../../core/helper/result";
import { planSchema } from "./settings_model";
import type { PlanElement } from "./settings_model";

const storageKey = "smokeflow.floor-plan.v1";
const readError = "Не удалось загрузить сохранённую схему.";

export const settingsRepository = {
  read(): Result<string, PlanElement[]> {
    return Result.safe(readError, () => {
      const data: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      const plan = planSchema.safeParse(data);
      return plan.success ? Result.ok<string, PlanElement[]>(plan.data) : Result.error<string, PlanElement[]>(readError);
    });
  },

  save(plan: PlanElement[]): Result<string, void> {
    return Result.safe("Не удалось сохранить схему в браузере.", () => {
      localStorage.setItem(storageKey, JSON.stringify(plan));
    });
  },
};
