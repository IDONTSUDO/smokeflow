import type { Prisma } from "@prisma/client";
import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import {
  AccessLevel,
  CallbackStrategyWithValidationModel,
  CallBackStrategyPagination,
  HttpStrategyError,
  SubRouter,
} from "../../core/controllers/http_controller";
import type { ResponseBase } from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import { StorageModel, StorageSearchModel, UnitModel, UnitSearchModel } from "./storage_model";
import { storageRepository } from "./storage_repository";

export const featureDbModel = "storage";
export const unitDbModel = "measurementUnit";
const pageSize = 20;

class ListStorage extends CallBackStrategyPagination<Prisma.StorageAggregateArgs> {
  readonly dbCollectionName = featureDbModel;
  readonly pageSize = pageSize;
  readonly validationPageExpression = /^(?![1-9][0-9]{0,7}$)[\s\S]*$/;

  call = async (page: number) => (await storageRepository.readPage(page, this.pageSize)).fold(
    (data) => Result.ok(data),
    () => Result.error(new HttpStrategyError(503, "Не удалось загрузить склад.")),
  );

  helper(_page: number, result: ResponseBase) {
    return result;
  }
}

class SearchStorage extends CallbackStrategyWithValidationModel<StorageSearchModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = StorageSearchModel;

  async call(model: StorageSearchModel) {
    return (await storageRepository.readPage(model.page, pageSize, model)).fold(
      (data) => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось выполнить поиск по складу.")),
    );
  }
}

class CreateStorageItem extends CallbackStrategyWithValidationModel<StorageModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = StorageModel;

  async call(model: StorageModel) {
    return (await storageRepository.create(model)).fold(
      (item) => Result.ok(item),
      () => Result.error(new HttpStrategyError(503, "Не удалось создать складскую позицию.")),
    );
  }
}

class SearchMeasurementUnit extends CallbackStrategyWithValidationModel<UnitSearchModel> {
  readonly dbCollectionName = unitDbModel;
  readonly validationModel = UnitSearchModel;

  async call(model: UnitSearchModel) {
    return (await storageRepository.searchUnits(model.name)).fold(
      (data) => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось найти единицы измерения.")),
    );
  }
}

class CreateMeasurementUnit extends CallbackStrategyWithValidationModel<UnitModel> {
  readonly dbCollectionName = unitDbModel;
  readonly validationModel = UnitModel;

  async call(model: UnitModel) {
    return (await storageRepository.createUnit(model.name)).fold(
      (data) => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось добавить единицу измерения.")),
    );
  }
}

export class StorageFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/create/new/measurement-unit", new CreateMeasurementUnit(), AccessLevel.user, "POST"),
      new SubRouter("/search/measurement-unit", new SearchMeasurementUnit(), AccessLevel.user, "POST"),
      new SubRouter("/get/all/storage", new ListStorage(), AccessLevel.user, "GET"),
      new SubRouter("/search/storage", new SearchStorage(), AccessLevel.user, "POST"),
      new SubRouter("/create/new/storage", new CreateStorageItem(), AccessLevel.user, "POST"),
    ];
  }
}
