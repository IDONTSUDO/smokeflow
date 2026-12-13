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

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  brand?: string | null;

  @Transform(trim)
  @IsOptional()
  @IsString()
  @MaxLength(50)
  category?: string | null;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(2147483647)
  unitCost!: number;
}

export class StorageCreateModel extends StorageModel {
  @IsInt()
  @Min(0)
  @Max(2147483647)
  initialBalance!: number;
}

export class StorageEditModel extends StorageModel {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(2147483647)
  actualBalance!: number;

  @IsNumber({ maxDecimalPlaces: 6 })
  @Min(0)
  @Max(2147483647)
  previousBalance!: number;
}

export class StorageSearchModel {
  @IsIn(["name", "unitsOfMeasurement", "category", "brand", "productType"])
  field!: "name" | "unitsOfMeasurement" | "category" | "brand" | "productType";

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
