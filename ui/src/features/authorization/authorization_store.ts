import makeAutoObservable from "mobx-store-inheritance";
import { FormState } from "../../core/store/base_store";
import { AuthorizationHttpRepository } from "./authorization_http_repository";
import { AuthorizationModel } from "./authorization_model";
import type { NavigateFunction } from "react-router-dom";
import { AuthorizationLocalStorageRepository } from "../../core/repository/authorization_local_storage_repository";
import { message } from "antd";
import { ReportsScreenPath } from "../reports/reports_screen";

export class AuthorizationStore extends FormState<AuthorizationModel> {
    onClickAuthButton = async () => {
        (await this.viewModel.validMessage<AuthorizationModel>()).map(async (model) => (await this.authorizationHttpRepository.authorization(model)).fold((s) => {
            this.authorizationLocalStorageRepository.setAuthStatus(true);
            this.authorizationLocalStorageRepository.setJwtToken(s.token);
            this.navigate?.(ReportsScreenPath)
        }, () => {
            message.error('ошибка авторизации');
        }))
    }
    authorizationHttpRepository: AuthorizationHttpRepository = new AuthorizationHttpRepository();
    authorizationLocalStorageRepository: AuthorizationLocalStorageRepository = new AuthorizationLocalStorageRepository();
    viewModel: AuthorizationModel = new AuthorizationModel();
    constructor() {
        super();
        makeAutoObservable(this);
    }
    init = async (navigate?: NavigateFunction): Promise<any> => {
        super.init(navigate);
        this.authorizationLocalStorageRepository.isAuth().map((_) => navigate?.(ReportsScreenPath));

    }
}


