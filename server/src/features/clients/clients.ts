import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import { Prisma } from "@prisma/client";
import {
  AccessLevel,
  CallbackStrategyWithValidationModel,
  HttpStrategyError,
  CallbackStrategyCreateDbModel,
  CallBackStrategyDeleteModelByQueryId,
  CallBackStrategyPagination,
  CallbackStrategyUpdateModel,
  SubRouter,
} from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import type { ResponseBase } from "../../core/controllers/http_controller";
import { clientsRepository } from "./clients_repository";
import { Equals, isDateString, IsIn, IsInt, Min, Max, MaxLength, IsNotEmpty, IsBoolean, IsNumber, IsOptional, IsString, ValidateIf } from "class-validator";
import { ClassConstructor } from "class-transformer";

export const featureDbModel = "client";

export class ClientsModel {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  strengthPreference?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  favoriteFlavors?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  excludedFlavors?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  staffComment?: string | null;
  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  isTelegrammMessengerIntegrate?: boolean;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  isMaxMessengerIntegrate?: boolean;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  isBlockMessages?: boolean;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  userIsBlockBotTelegramm?: boolean;

  @ValidateIf((_, value: unknown) => value !== undefined)
  @IsBoolean()
  userIsBlockBotMax?: boolean;

  @IsOptional()
  @IsString()
  phone?: string | null;

  @IsOptional()
  @IsString()
  telegrammMessengerUserName?: string | null;

  @IsOptional()
  @IsString()
  maxMessengerUserName?: string | null;

  @IsOptional()
  @IsString()
  fullName?: string | null;
}

export class ClientsCreateModel extends ClientsModel {
  @IsNotEmpty({ message: "Укажите ФИО или телефон." })
  get contact() {
    return [this.fullName, this.phone].find(value => typeof value === "string" && value.trim());
  }
}

export class ClientsEditModel extends ClientsModel {
  @IsNumber()
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;
}

const flags = [
  "isTelegrammMessengerIntegrate", "isMaxMessengerIntegrate", "isBlockMessages",
  "userIsBlockBotTelegramm", "userIsBlockBotMax",
];

export class ClientSearchModel {
  @IsIn(Object.values(Prisma.ClientScalarFieldEnum))
  prop!: Prisma.ClientScalarFieldEnum;

  get isFlag() {
    return flags.includes(this.prop);
  }

  @Equals(true, { message: "Некорректное значение поиска." })
  get validSearch() {
    if (typeof this.value !== "string") return false;
    if (this.prop === "id") return /^[1-9][0-9]*$/.test(this.value) && Number(this.value) <= 2147483647;
    if (this.prop === "createDate") return /^\d{4}-\d{2}-\d{2}$/.test(this.value) && isDateString(this.value, { strict: true });
    return !this.isFlag || ["true", "false"].includes(this.value);
  }

  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  value!: string;

  @IsInt()
  @Min(1)
  @Max(99999999)
  page!: number;
}

const readPage = async (page: number, search?: ClientSearchModel) =>
  (await clientsRepository.readPage(page, search)).fold(
    data => Result.ok(data),
    () => Result.error(new HttpStrategyError(503, "Не удалось загрузить клиентов.")),
  );

export class GetAllClients extends CallBackStrategyPagination<Prisma.ClientAggregateArgs> {
  dbCollectionName = featureDbModel;
  validationPageExpression = /^(?![1-9][0-9]{0,7}$)[\s\S]*$/;
  call = (page: number) => readPage(page);
  helper(_page: number, result: ResponseBase) {
    return result;
  }
}

export class EditClients extends CallbackStrategyUpdateModel<ClientsEditModel> {
  dbCollectionName: string = featureDbModel;
  validationModel: ClassConstructor<ClientsEditModel> = ClientsEditModel;
}

export class FindClients extends CallbackStrategyWithValidationModel<ClientSearchModel> {
  validationModel = ClientSearchModel;
  call = (model: ClientSearchModel) => readPage(model.page, model);
  dbCollectionName: string = featureDbModel;
}

export class DeleteClients extends CallBackStrategyDeleteModelByQueryId {
  validationPageExpression = /^(?![1-9][0-9]{0,9}$)[\s\S]*$/;
  dbCollectionName: string = featureDbModel;
}

export class CreateNewClients extends CallbackStrategyCreateDbModel<ClientsCreateModel> {
  validationModel: ClassConstructor<ClientsCreateModel> = ClientsCreateModel;
  dbCollectionName: string = featureDbModel;
}

class ClientHistoryModel {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;

  @IsInt()
  @Min(1)
  @Max(99999999)
  page!: number;
}

class ClientHistory extends CallbackStrategyWithValidationModel<ClientHistoryModel> {
  dbCollectionName = featureDbModel;
  validationModel = ClientHistoryModel;

  async call({ id, page }: ClientHistoryModel) {
    return (await clientsRepository.history(id, page)).fold(
      data => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить историю заказов.")),
    );
  }
}

export class ClientsFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/clients/history", new ClientHistory(), AccessLevel.user, "POST"),
      new SubRouter("/get/all/clients", new GetAllClients(), AccessLevel.user, "GET"),
      new SubRouter("/edit/clients", new EditClients(), AccessLevel.user, "PUT"),
      new SubRouter("/find/clients", new FindClients(), AccessLevel.user, "POST"),
      new SubRouter("/delete/clients", new DeleteClients(), AccessLevel.user, "POST"),
      new SubRouter(
        "/create/new/clients",
        new CreateNewClients(),
        AccessLevel.user,
        "POST",
      ),
    ];
  }
}
