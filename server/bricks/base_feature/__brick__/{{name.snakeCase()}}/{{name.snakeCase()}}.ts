import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import { Prisma } from "@prisma/client";
import {
  AccessLevel,
  CallbackFind,
  CallbackStrategyCreateDbModel,
  CallBackStrategyDeleteModelByQueryId,
  CallBackStrategyPagination,
  CallbackStrategyUpdateModel,
  SubRouter,
} from "../../core/controllers/http_controller";
import { IsNumber, IsString } from "class-validator";
import { ClassConstructor } from "class-transformer";

export const featureDbModel = "{{name.snakeCase()}}";

export class {{ name.pascalCase() }}Model {
  @IsString()
  helper: string;
}

export class {{ name.pascalCase() }}EditModel extends {{ name.pascalCase() }}Model {
  @IsNumber()
  id: number;
}

export class GetAll{{ name.pascalCase() }} extends CallBackStrategyPagination<Prisma.RecognitionCategoryWhereInput> {
  dbCollectionName: string = featureDbModel;
}

export class Edit{{ name.pascalCase() }} extends CallbackStrategyUpdateModel<{{ name.pascalCase() }}EditModel> {
  dbCollectionName: string = featureDbModel;
  validationModel: ClassConstructor<{{ name.pascalCase() }}EditModel> = {{ name.pascalCase() }}EditModel;
}

export class Find{{ name.pascalCase() }} extends CallbackFind {
  dbCollectionName: string = featureDbModel;
}

export class Delete{{ name.pascalCase() }} extends CallBackStrategyDeleteModelByQueryId {
  dbCollectionName: string = featureDbModel;
}

export class CreteNew{{ name.pascalCase() }} extends CallbackStrategyCreateDbModel<{{ name.pascalCase() }}Model> {
  validationModel: ClassConstructor<{{ name.pascalCase() }}Model> = {{ name.pascalCase() }}Model;
  dbCollectionName: string = featureDbModel;
}

export class {{ name.pascalCase() }}Feature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/get/all/{{name.snakeCase()}}", new GetAll{{ name.pascalCase() }}(), AccessLevel.admin, "GET"),
      new SubRouter("/edit/{{name.snakeCase()}}", new Edit{{ name.pascalCase() }}(), AccessLevel.admin, "PUT"),
      new SubRouter("/find/{{name.snakeCase()}}", new Find{{ name.pascalCase() }}(), AccessLevel.admin, "POST"),
      new SubRouter("/delete/{{name.snakeCase()}}", new Delete{{ name.pascalCase() }}(), AccessLevel.admin, "POST"),
      new SubRouter(
        "/create/new/{{name.snakeCase()}}",
        new CreteNew{{ name.pascalCase() }}(),
        AccessLevel.admin,
        "POST",
      ),
    ];
  }
}
