import { Matches, MaxLength, ValidateIf } from "class-validator";

export type MessengerProvider = "telegram" | "max";

export class IntegrationModel {
  @ValidateIf((_, value: unknown) => value !== undefined)
  @MaxLength(512)
  @Matches(/^\S*$/)
  token?: string;

  @Matches(/^(?:-?[0-9]{1,19})?$/)
  chatId!: string;
}

export class TelegramIntegrationModel extends IntegrationModel {
  @Matches(/^(?:-?[0-9]{1,19}|@[a-zA-Z0-9_]{1,64})?$/)
  declare chatId: string;
}
