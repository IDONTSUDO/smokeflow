

import { CrudHttpRepository } from "../../core/repository/http_repository";
import type { OrdersModel } from "./orders_model";

export class OrdersHttpRepository extends CrudHttpRepository < OrdersModel > {
    featurePath: string = '/orders';
}
