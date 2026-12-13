import { Prisma } from "@prisma/client";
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
import { StorageCreateModel, StorageEditModel, StorageSearchModel, CatalogModel, CatalogSearchModel } from "./storage_model";
import { storageRepository, type Catalog } from "./storage_repository";

export const featureDbModel = "storage";
export const unitDbModel = "measurementUnit";
export const productTypeDbModel = "productType";
export const categoryDbModel = "productCategory";
export const brandDbModel = "productBrand";
const catalogKeys = {
  measurementUnit: "units", productType: "types", productCategory: "categories", productBrand: "brands",
} satisfies Record<Catalog, string>;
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

class CreateStorageItem extends CallbackStrategyWithValidationModel<StorageCreateModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = StorageCreateModel;

  async call(model: StorageCreateModel) {
    return (await storageRepository.create(model)).fold(
      (item) => Result.ok(item),
      () => Result.error(new HttpStrategyError(503, "Не удалось создать складскую позицию.")),
    );
  }
}

class EditStorageItem extends CallbackStrategyWithValidationModel<StorageEditModel> {
  readonly dbCollectionName = featureDbModel;
  readonly validationModel = StorageEditModel;

  async call(model: StorageEditModel) {
    return (await storageRepository.update(model)).fold(
      item => Result.ok(item),
      error => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2025"
        ? Result.error(new HttpStrategyError(409, "Остаток изменился или позиция удалена."))
        : Result.error(new HttpStrategyError(503, "Не удалось изменить складскую позицию.")),
    );
  }
}

class SearchCatalog extends CallbackStrategyWithValidationModel<CatalogSearchModel> {
  readonly validationModel = CatalogSearchModel;

  constructor(readonly dbCollectionName: Catalog) { super(); }

  async call(model: CatalogSearchModel) {
    return (await storageRepository.searchCatalog(this.dbCollectionName, model.name)).fold(
      names => Result.ok({ [catalogKeys[this.dbCollectionName]]: names }),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить справочник.")),
    );
  }
}

class CreateCatalogEntry extends CallbackStrategyWithValidationModel<CatalogModel> {
  readonly validationModel = CatalogModel;

  constructor(readonly dbCollectionName: Catalog) { super(); }

  async call(model: CatalogModel) {
    return (await storageRepository.createEntry(this.dbCollectionName, model.name)).fold(
      data => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось добавить запись в справочник.")),
    );
  }
}

export class StorageFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/create/new/product-category", new CreateCatalogEntry(categoryDbModel), AccessLevel.user, "POST"),
      new SubRouter("/search/product-category", new SearchCatalog(categoryDbModel), AccessLevel.user, "POST"),
      new SubRouter("/create/new/product-brand", new CreateCatalogEntry(brandDbModel), AccessLevel.user, "POST"),
      new SubRouter("/search/product-brand", new SearchCatalog(brandDbModel), AccessLevel.user, "POST"),
      new SubRouter("/create/new/product-type", new CreateCatalogEntry(productTypeDbModel), AccessLevel.user, "POST"),
      new SubRouter("/search/product-type", new SearchCatalog(productTypeDbModel), AccessLevel.user, "POST"),
      new SubRouter("/create/new/measurement-unit", new CreateCatalogEntry(unitDbModel), AccessLevel.user, "POST"),
      new SubRouter("/search/measurement-unit", new SearchCatalog(unitDbModel), AccessLevel.user, "POST"),
      new SubRouter("/get/all/storage", new ListStorage(), AccessLevel.user, "GET"),
      new SubRouter("/search/storage", new SearchStorage(), AccessLevel.user, "POST"),
      new SubRouter("/edit/storage", new EditStorageItem(), AccessLevel.user, "PUT"),
      new SubRouter("/create/new/storage", new CreateStorageItem(), AccessLevel.user, "POST"),
    ];
  }
}
