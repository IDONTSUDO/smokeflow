import { Transform, Type } from "class-transformer";
import {
  ArrayMaxSize, ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsInt, IsObject,
  IsString, IsOptional, Length, Max, Min, IsUUID, ValidateNested,
} from "class-validator";

export class WaiterShiftModel {
  @IsInt() @Min(1) @Max(100)
  floor!: number;

  @IsString() @Length(1, 256)
  tableId!: string;
}

export class VisitModel {
  @IsInt() @Min(1) @Max(2147483647)
  visitId!: number;
}

class LineModel {
  @IsOptional() @IsString() @Length(0, 256)
  seatId?: string;


  @IsIn(["storage", "recipe"])
  kind!: "storage" | "recipe";

  @IsInt() @Min(1) @Max(2147483647)
  id!: number;

  @IsInt() @Min(1) @Max(1000000)
  quantity!: number;
}

class GuestsModel extends VisitModel {
  @IsArray() @ArrayUnique() @ArrayMaxSize(100)
  @IsInt({ each: true }) @Min(1, { each: true }) @Max(2147483647, { each: true })
  clientIds!: number[];
}

export class OrderModel extends GuestsModel {
  @IsUUID()
  requestId!: string;

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(100)
  @ArrayUnique((line: LineModel) => line?.kind + ":" + line?.id)
  @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => LineModel)
  lines!: LineModel[];
}

export class WaiterShiftEditModel extends GuestsModel {
  @IsInt() @Min(1) @Max(2147483647)
  id!: number;
}

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class TimerTemplateModel {
  @Transform(trim) @IsString() @Length(1, 80)
  name!: string;

  @IsInt() @Min(1) @Max(120)
  minutes!: number;
}

export class TimerModel extends VisitModel {
  @IsOptional() @Transform(trim) @IsString() @Length(0, 80)
  name?: string;

  @IsOptional() @Transform(trim) @IsString() @Length(0, 300)
  comment?: string;


  @IsInt() @Min(0) @Max(120)
  minutes!: number;
}

class BillModel {
  @IsString() @Length(0, 256)
  seatId!: string;

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(100)
  @IsInt({ each: true }) @Min(0, { each: true }) @Max(1000000, { each: true })
  quantities!: number[];
}

export class BillsModel extends VisitModel {
  @IsInt() @Min(1) @Max(2147483647)
  id!: number;

  @IsInt() @Min(0) @Max(2147483646)
  billRevision!: number;

  @IsArray() @ArrayNotEmpty() @ArrayMaxSize(100)
  @IsObject({ each: true }) @ValidateNested({ each: true }) @Type(() => BillModel)
  bills!: BillModel[];
}
