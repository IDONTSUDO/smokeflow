import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import {
  AccessLevel,
  CallbackStrategyWithEmpty,
  CallbackStrategyWithValidationModel,
  HttpStrategyError,
  SubRouter,
} from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import { IntegrationModel, TelegramIntegrationModel } from "./integrations_model";
import type { MessengerProvider } from "./integrations_model";
import { integrationsRepository } from "./integrations_repository";

export const featureDbModel = "messengerIntegration";

class ReadIntegration extends CallbackStrategyWithEmpty {
  readonly dbCollectionName = featureDbModel;

  constructor(private readonly provider: MessengerProvider) {
    super();
  }

  async call() {
    return (await integrationsRepository.read(this.provider)).fold(
      (settings) => Result.ok(settings),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить настройки интеграции.")),
    );
  }
}

class SaveIntegration extends CallbackStrategyWithValidationModel<IntegrationModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel;

  constructor(private readonly provider: MessengerProvider) {
    super();
    this.validationModel = provider === "telegram" ? TelegramIntegrationModel : IntegrationModel;
  }

  async call(model: IntegrationModel) {
    return (await integrationsRepository.save(this.provider, model)).fold(
      (settings) => Result.ok(settings),
      () => Result.error(new HttpStrategyError(503, "Не удалось сохранить настройки интеграции.")),
    );
  }
}

export class IntegrationsFeature extends FeatureHttpController {
  constructor() {
    super();
    const providers: MessengerProvider[] = ["telegram", "max"];
    this.subRoutes = providers.flatMap((provider) => {
      const path = `/settings/integrations/${provider}`;
      return [
        new SubRouter(path, new ReadIntegration(provider), AccessLevel.user, "GET"),
        new SubRouter(path, new SaveIntegration(provider), AccessLevel.user, "PUT"),
      ];
    });
  }
}
