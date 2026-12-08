

import { HttpRepository } from "../../core/repository/http_repository";

export class AuthorizationWorkerHttpRepository extends HttpRepository {
    featurePath: string = '/authorization_worker';
}
