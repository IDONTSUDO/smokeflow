import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import {
  AccessLevel,
  CallbackStrategyWithEmpty,
  CallbackStrategyWithValidationModel,
  HttpStrategyError,
  SubRouter,
} from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import { SettingsModel } from "./settings_model";
import { settingsRepository } from "./settings_repository";

export const featureDbModel = "settings";
export const settingsPath = "/settings/floor-plan";

class ReadSettings extends CallbackStrategyWithEmpty {
  readonly dbCollectionName = featureDbModel;

  async call(userId?: number) {
    if (userId === undefined) return Result.error(new HttpStrategyError(401, "Требуется авторизация."));
    return (await settingsRepository.read(userId)).fold(
      (settings) => Result.ok(settings ?? { revision: 0, building: null }),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить настройки.")),
    );
  }
}

class SaveSettings extends CallbackStrategyWithValidationModel<SettingsModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = SettingsModel;

  async call(model: SettingsModel, userId?: number) {
    if (userId === undefined) return Result.error(new HttpStrategyError(401, "Требуется авторизация."));
    return (await settingsRepository.save(userId, model.revision, model.building)).fold(
      ({ revision }) => revision === null
        ? Result.error(new HttpStrategyError(409, "План уже изменён в другой сессии."))
        : Result.ok({ revision }),
      () => Result.error(new HttpStrategyError(503, "Не удалось сохранить настройки.")),
    );
  }
}

export class SettingsFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter(settingsPath, new ReadSettings(), AccessLevel.user, "GET"),
      new SubRouter(settingsPath, new SaveSettings(), AccessLevel.user, "PUT"),
    ];
  }
}
