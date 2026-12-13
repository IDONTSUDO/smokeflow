import { Prisma } from "@prisma/client";
import { FeatureHttpController } from "../../core/controllers/feature_http_controller";
import {
  AccessLevel, CallBackStrategyPagination, CallbackStrategyWithValidationModel,
  HttpStrategyError, type ResponseBase, SubRouter,
} from "../../core/controllers/http_controller";
import { Result } from "../../core/helpers/result";
import { RecipeComposerModel, RecipeDescriptionEditModel, RecipePriceEditModel, RecipeSearchModel, RecipeTagSearchModel } from "./recipe_model";
import { recipeRepository } from "./recipe_repository";

export const featureDbModel = "recipe";

const readRecipes = async (page: number, search?: RecipeSearchModel) =>
  (await recipeRepository.read(page, search)).fold(
    data => Result.ok(data),
    () => Result.error(new HttpStrategyError(503, "Не удалось загрузить рецепты.")),
  );

class GetRecipes extends CallBackStrategyPagination<Prisma.RecipeAggregateArgs> {
  dbCollectionName = featureDbModel;
  validationPageExpression = /^(?![1-9][0-9]{0,7}$)[\s\S]*$/;
  call = (page: number) => readRecipes(page);
  helper(_page: number, result: ResponseBase) {
    return result;
  }
}

class SearchRecipes extends CallbackStrategyWithValidationModel<RecipeSearchModel> {
  dbCollectionName = featureDbModel;
  validationModel = RecipeSearchModel;
  call = (model: RecipeSearchModel) => readRecipes(model.page, model);
}

class SearchRecipeTags extends CallbackStrategyWithValidationModel<RecipeTagSearchModel> {
  dbCollectionName = "recipeTag";
  validationModel = RecipeTagSearchModel;

  async call(model: RecipeTagSearchModel) {
    return (await recipeRepository.tags(model.query)).fold(
      tags => Result.ok(tags.map(tag => tag.name)),
      () => Result.error(new HttpStrategyError(503, "Не удалось загрузить теги.")),
    );
  }
}

class CreateRecipe extends CallbackStrategyWithValidationModel<RecipeComposerModel> {
  dbCollectionName = featureDbModel;
  validationModel = RecipeComposerModel;

  async call(model: RecipeComposerModel) {
    return (await recipeRepository.create(model)).fold(
      data => Result.ok(data),
      error => error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2003"
        ? Result.error(new HttpStrategyError(409, "Компонент отсутствует на складе."))
        : Result.error(new HttpStrategyError(503, "Не удалось сохранить рецепт.")),
    );
  }
}

class UpdateRecipePrice extends CallbackStrategyWithValidationModel<RecipePriceEditModel> {
  dbCollectionName = featureDbModel;
  validationModel = RecipePriceEditModel;

  async call(model: RecipePriceEditModel) {
    return (await recipeRepository.updatePrice(model)).fold(
      data => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось изменить цену.")),
    );
  }
}

class UpdateRecipeDescription extends CallbackStrategyWithValidationModel<RecipeDescriptionEditModel> {
  dbCollectionName = featureDbModel;
  validationModel = RecipeDescriptionEditModel;

  async call(model: RecipeDescriptionEditModel) {
    return (await recipeRepository.updateDescription(model)).fold(
      data => Result.ok(data),
      () => Result.error(new HttpStrategyError(503, "Не удалось изменить описание.")),
    );
  }
}

export class RecipeComposerFeature extends FeatureHttpController {
  constructor() {
    super();
    this.subRoutes = [
      new SubRouter("/get/all/recipe", new GetRecipes(), AccessLevel.user, "GET"),
      new SubRouter("/search/recipe-tags", new SearchRecipeTags(), AccessLevel.user, "POST"),
      new SubRouter("/search/recipe", new SearchRecipes(), AccessLevel.user, "POST"),
      new SubRouter("/edit/recipe/description", new UpdateRecipeDescription(), AccessLevel.user, "PUT"),
      new SubRouter("/edit/recipe/price", new UpdateRecipePrice(), AccessLevel.user, "PUT"),
      new SubRouter("/create/new/recipe", new CreateRecipe(), AccessLevel.user, "POST"),
    ];
  }
}
