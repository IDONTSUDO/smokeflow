import { IsNotEmpty, IsString } from "class-validator";
import { ValidationModel } from "../../core/model/validation_model";

export class AuthorizationModel extends ValidationModel {
    @IsString({ message: 'Поле логин обязательно для заполнения' })
    @IsNotEmpty({ message: 'Поле  логин не должно быть пустым' })
    login: string;
    @IsString({ message: 'Поле пароль обязательно для заполнения' })
    @IsNotEmpty({ message: 'Поле  пароль не должно быть пустым' })
    password: string;
}
