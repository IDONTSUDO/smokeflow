

import { CrudHttpRepository } from "../../core/repository/http_repository";
import type { StorageModel } from "./storage_model";

export class StorageHttpRepository extends CrudHttpRepository < StorageModel > {
    featurePath: string = '/storage';
}
