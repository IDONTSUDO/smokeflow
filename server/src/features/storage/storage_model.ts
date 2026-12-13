import { Transform } from "class-transformer";
import { IsIn, IsInt, IsOptional, IsNotEmpty, IsNumber, IsString, Max, MaxLength, Min } from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class StorageModel {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  unitsOfMeasurement!: string;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  productType?: string | null;

  @IsInt()
  @Min(0)
  @Max(2147483647)
  initialBalance!: number;

  @IsInt()
  @Min(0)
  @Max(2147483647)
  unitCost!: number;
}

export class StorageEditModel extends StorageModel {
  @IsNumber()
  id!: number;
}

export class StorageSearchModel {
  @IsIn(["name", "unitsOfMeasurement", "productType"])
  field!: "name" | "unitsOfMeasurement" | "productType";

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  query!: string;

  @IsInt()
  @Min(1)
  @Max(99999999)
  page!: number;
}

export class CatalogSearchModel {
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  name!: string;
}

export class CatalogModel extends CatalogSearchModel {
  @IsNotEmpty()
  declare name: string;
}

export class CatalogEditModel extends CatalogModel {
  @IsNumber()
  id!: number;
}
