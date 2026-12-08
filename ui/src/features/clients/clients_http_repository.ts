

import { CrudHttpRepository } from "../../core/repository/http_repository";
import type { ClientsModel } from "./clients_model";

export class ClientsHttpRepository extends CrudHttpRepository < ClientsModel > {
    featurePath: string = '/clients';
}
