import { Transform, Type } from "class-transformer";
import {
  ArrayNotEmpty, ArrayUnique, IsArray, IsIn, IsInt, IsNotEmpty, IsNumber, IsOptional,
  IsObject, IsString, Matches, Max, MaxLength, Min, ValidateNested,
} from "class-validator";

const trim = ({ value }: { value: unknown }) => typeof value === "string" ? value.trim() : value;

export class RecipeComponentModel {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  storageId!: number;

  @IsString()
  @Matches(/^(?!0+(?:\.0+)?$)\d{1,10}(?:\.\d{1,6})?$/)
  quantity!: string;
}

export class RecipePriceModel {
  @IsOptional()
  @IsString()
  @Matches(/^\d{1,10}(?:\.\d{1,2})?$/)
  salePrice?: string | null;
}

export class RecipePriceEditModel extends RecipePriceModel {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;
}

export class RecipeDescriptionEditModel {
  @IsInt()
  @Min(1)
  @Max(2147483647)
  id!: number;

  @Transform(trim)
  @IsString()
  description!: string;
}

export class RecipeTagSearchModel {
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  query!: string;
}

export class RecipeComposerModel extends RecipePriceModel {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  @Matches(/\S/, { each: true })
  tags?: string[];


  @Transform(trim)
  @IsOptional()
  @IsString()
  description?: string;

  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique((item: RecipeComponentModel) => item?.storageId)
  @IsObject({ each: true })
  @ValidateNested({ each: true })
  @Type(() => RecipeComponentModel)
  components!: RecipeComponentModel[];
}

export class RecipeComposerEditModel extends RecipeComposerModel {
  @IsNumber()
  id!: number;
}

export class RecipeSearchModel {
  @IsIn(["name", "description", "tags", "components"])
  field!: "name" | "description" | "tags" | "components";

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
