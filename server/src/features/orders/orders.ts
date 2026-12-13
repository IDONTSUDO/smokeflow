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

export const featureDbModel = "orders";

export class OrdersModel {
  @IsString()
  helper: string;
}

export class OrdersEditModel extends OrdersModel {
  @IsNumber()
  id: number;
}

export class GetAllOrders extends CallBackStrategyPagination<any> {
  dbCollectionName: string = featureDbModel;
}

export class EditOrders extends CallbackStrategyUpdateModel<OrdersEditModel> {
  dbCollectionName: string = featureDbModel;
  validationModel: ClassConstructor<OrdersEditModel> = OrdersEditModel;
}

export class FindOrders extends CallbackFind {
  dbCollectionName: string = featureDbModel;
}

export class DeleteOrders extends CallBackStrategyDeleteModelByQueryId {
  dbCollectionName: string = featureDbModel;
}

export class CreteNewOrders extends CallbackStrategyCreateDbModel<OrdersModel> {
  validationModel: ClassConstructor<OrdersModel> = OrdersModel;
  dbCollectionName: string = featureDbModel;
}

export class OrdersFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/get/all/orders", new GetAllOrders(), AccessLevel.admin, "GET"),
      new SubRouter("/edit/orders", new EditOrders(), AccessLevel.admin, "PUT"),
      new SubRouter("/find/orders", new FindOrders(), AccessLevel.admin, "POST"),
      new SubRouter("/delete/orders", new DeleteOrders(), AccessLevel.admin, "POST"),
      new SubRouter(
        "/create/new/orders",
        new CreteNewOrders(),
        AccessLevel.admin,
        "POST",
      ),
    ];
  }
}
