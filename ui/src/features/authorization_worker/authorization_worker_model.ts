import { IsString } from "class-validator";
import { ValidationModel } from "../../core/model/validation_model";

export class AuthorizationWorkerModel extends ValidationModel {
    @IsString()
    description: string
}
