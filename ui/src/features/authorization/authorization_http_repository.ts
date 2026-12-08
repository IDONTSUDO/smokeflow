

import { HttpMethod, HttpRepository } from "../../core/repository/http_repository";
import type { AuthorizationModel } from "./authorization_model";

export class AuthorizationHttpRepository extends HttpRepository {
    authorization = (model: AuthorizationModel) => this._jsonRequest<{ token: string }>(HttpMethod.POST, this.featurePath, model);
    featurePath: string = '/admin/login';
}

