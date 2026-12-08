import makeAutoObservable from "mobx-store-inheritance";
import { CrudFormStore } from "../../core/store/base_store";
import { ClientsHttpRepository } from "./clients_http_repository";
import { ClientsModel } from "./clients_model";

export class ClientsStore extends CrudFormStore<ClientsModel, ClientsHttpRepository> {
    repository: ClientsHttpRepository = new ClientsHttpRepository();
    viewModel: ClientsModel = new ClientsModel();
    constructor() {
        super();
        makeAutoObservable(this);
        this.init();
    }
}


 