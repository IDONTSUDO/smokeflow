import makeAutoObservable from "mobx-store-inheritance";
import { FormState } from "../../core/store/base_store";
import { AuthorizationWorkerHttpRepository } from "./authorization_worker_http_repository";
import { AuthorizationWorkerModel } from "./authorization_worker_model";
export class AuthorizationWorkerStore extends FormState<AuthorizationWorkerModel> {
    repository: AuthorizationWorkerHttpRepository = new AuthorizationWorkerHttpRepository();
    viewModel: AuthorizationWorkerModel = new AuthorizationWorkerModel();
    constructor() {
        super();
        makeAutoObservable(this);
        this.init();
    }
}


