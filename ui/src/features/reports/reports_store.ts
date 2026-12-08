import makeAutoObservable from "mobx-store-inheritance";
import { CrudFormStore } from "../../core/store/base_store";
import { ReportsHttpRepository } from "./reports_http_repository";
import { ReportsModel } from "./reports_model";

export class ReportsStore extends CrudFormStore<ReportsModel, ReportsHttpRepository> {
    repository: ReportsHttpRepository = new ReportsHttpRepository();
    viewModel: ReportsModel = new ReportsModel();
    constructor() {
        super();
        makeAutoObservable(this);
        this.init();
    }
}


 