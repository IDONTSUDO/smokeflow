import makeAutoObservable from "mobx-store-inheritance";
import { CrudFormStore } from "../../core/store/base_store";
import { OrdersHttpRepository } from "./orders_http_repository";
import { OrdersModel } from "./orders_model";

export class OrdersStore extends CrudFormStore<OrdersModel, OrdersHttpRepository> {
    repository: OrdersHttpRepository = new OrdersHttpRepository();
    viewModel: OrdersModel = new OrdersModel();
    constructor() {
        super();
        makeAutoObservable(this);
        this.init();
    }
}


 