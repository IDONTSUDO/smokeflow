

import { CrudHttpRepository } from "../../core/repository/http_repository";
import type { ReportsModel } from "./reports_model";

export class ReportsHttpRepository extends CrudHttpRepository < ReportsModel > {
    featurePath: string = '/reports';
}
