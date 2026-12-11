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

  async call() {
    return (await settingsRepository.read()).fold(
      (settings) => Result.ok(settings ?? { revision: 0, building: null }),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить настройки.")),
    );
  }
}

class SaveSettings extends CallbackStrategyWithValidationModel<SettingsModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = SettingsModel;

  async call(model: SettingsModel) {
    return (await settingsRepository.save(model.revision, model.building)).fold(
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
      new SubRouter(settingsPath, new ReadSettings(), AccessLevel.public, "GET"),
      new SubRouter(settingsPath, new SaveSettings(), AccessLevel.public, "PUT"),
    ];
  }
}
