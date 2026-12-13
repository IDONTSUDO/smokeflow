import { RecipeTagsStore } from "./recipe_tags_store";
import { availability } from "./recipe_availability";
import { makeAutoObservable, runInAction } from "mobx";
import { CrudSearchStore } from "../../core/store/crud_search_store";
import { storageRepository } from "../storage/storage_http_repository";
import type { StoragePage } from "../storage/storage_model";
import { calculatePricing, normalizeDecimal, validPrice, validQuantity } from "./recipe_pricing";
import { recipeRepository } from "./recipe_http_repository";
import { recipeFields, type RecipeFilter, type RecipePage, type StockItem } from "./recipe_model";

export class RecipeStore {
  page: RecipePage | null = null;
  isLoading = false;
  loadError = "";
  private requestedPage = 1;
  private refreshing = false;
  refreshError = "";
  isSavingEdit = false;
  isModalOpen = false;
  editError = "";
  name = "";
  description = "";
  readonly tags = new RecipeTagsStore();
  editingDescription = false;
  salePrice = "";
  editing: RecipePage["data"][number] | null = null;
  components: { item: StockItem; quantity: string }[] = [];
  stockQuery = "";
  stockPage: StoragePage | null = null;
  stockError = "";
  searching = false;
  private stockRequest = 0;
  readonly search = new CrudSearchStore<RecipeFilter["field"]>(
    () => { this.page = null; void this.load(1); },
    () => this.isLoading || this.isSavingEdit,
    column => recipeFields.find(field => field.value === column.value),
  );

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get pricing() {
    const lines = this.editing
      ? this.editing.components.map(({ storage, quantity }) => ({ unitCost: storage.unitCost, quantity }))
      : this.components.map(({ item, quantity }) => ({ unitCost: item.unitCost, quantity: normalizeDecimal(quantity) }));
    return calculatePricing(normalizeDecimal(this.salePrice), lines);
  }

  setPrice(value: string) {
    this.salePrice = value;
    this.editError = "";
  }

  setDescription(value: string) {
    this.description = value;
    this.editError = "";
  }

  edit(id: number, field: "price" | "description") {
    const recipe = this.page?.data.find(row => row.id === id);
    if (!recipe || this.isSavingEdit || this.isLoading) return;
    this.editing = recipe;
    this.editingDescription = field === "description";
    this.description = recipe.description ?? "";
    this.salePrice = recipe.salePrice?.replace(".", ",") ?? "";
    this.editError = "";
    this.isModalOpen = true;
  }

  get rows() {
    return this.page?.data.map(({ id, name, description, tags, salePrice, components }) => {
      const pricing = calculatePricing(salePrice, components.map(({ storage, quantity }) => ({ unitCost: storage.unitCost, quantity })));
      return {
        name,
        description: { id, text: description },
        tags,
        components: components.map(({ storage, quantity }) =>
          `${storage.name} — ${quantity.replace(".", ",")} ${storage.unitsOfMeasurement}`).join("\n"),
        ...pricing,
        salePrice: { id, text: pricing.salePrice },
        availability: availability(components),
      };
    });
  }

  models() {
    return this.rows;
  }

  selectPage(page: number) {
    if (!this.isSavingEdit) void this.load(page);
  }

  async refresh() {
    if (!this.page || this.refreshing || this.isLoading || this.isModalOpen || this.loadError) return;
    const page = this.page;
    this.refreshing = true;
    const result = await recipeRepository.read(page.currentPage, this.search.active);
    runInAction(() => {
      this.refreshing = false;
      if (this.page !== page || this.isLoading || this.isModalOpen || this.loadError) return;
      result.fold(
        data => { this.page = data; this.refreshError = ""; },
        () => { this.refreshError = "Не удалось обновить остатки. Данные могут быть устаревшими."; },
      );
    });
  }

  async load(page = this.requestedPage) {
    if (this.isLoading) return;
    this.requestedPage = page;
    this.isLoading = true;
    this.loadError = "";
    this.refreshError = "";
    const result = await recipeRepository.read(page, this.search.active);
    runInAction(() => {
      this.isLoading = false;
      result.fold(
        data => { this.page = data; },
        error => { this.loadError = error; },
      );
    });
  }

  modalShow() {
    if (this.isSavingEdit || this.isModalOpen) return;
    this.editing = null;
    this.editingDescription = false;
    this.description = "";
    this.tags.reset();
    this.salePrice = "";
    this.name = "";
    this.components = [];
    this.editError = "";
    this.stockQuery = "";
    this.isModalOpen = true;
    void this.loadStock();
  }

  modalCancel() {
    if (this.isSavingEdit) return;
    this.stockRequest++;
    this.isModalOpen = false;
  }

  setName(value: string) {
    this.name = value;
    this.editError = "";
  }

  setStockQuery(value: string) {
    this.stockQuery = value;
    void this.loadStock(1, true);
  }

  async loadStock(page = 1, delay = false) {
    const request = ++this.stockRequest;
    this.searching = true;
    this.stockError = "";
    this.stockPage = null;
    if (delay) await new Promise(resolve => setTimeout(resolve, 200));
    if (request !== this.stockRequest) return;
    const query = this.stockQuery.trim();
    const result = query
      ? await storageRepository.search(page, { field: "name", query })
      : await storageRepository.read(page);
    runInAction(() => {
      if (request !== this.stockRequest) return;
      this.searching = false;
      result.fold(
        data => { this.stockPage = data; },
        error => { this.stockError = error; },
      );
    });
  }

  hasItem(id: number) {
    return this.components.some(({ item }) => item.id === id);
  }

  add(item: StockItem) {
    if (this.hasItem(item.id)) return;
    this.components.push({ item, quantity: "" });
    this.editError = "";
  }

  remove(id: number) {
    this.components = this.components.filter(({ item }) => item.id !== id);
    this.editError = "";
  }

  setQuantity(index: number, value: string) {
    this.components[index].quantity = value;
    this.editError = "";
  }

  async save() {
    if (this.isSavingEdit || this.isLoading || !this.isModalOpen) return;
    const salePrice = normalizeDecimal(this.salePrice) || null;
    if (salePrice !== null && !validPrice(salePrice)) {
      this.editError = "Введите неотрицательную цену с точностью до копеек.";
      return;
    }
    const name = this.name.trim();
    if (!this.editing && (!name || !this.components.length)) {
      this.editError = !name ? "Введите название рецепта." : "Добавьте хотя бы один компонент со склада.";
      return;
    }
    const components = this.components.map(({ item, quantity }) => ({
      storageId: item.id, quantity: normalizeDecimal(quantity),
    }));
    const invalid = components.findIndex(({ quantity }) => !validQuantity(quantity));
    if (!this.editing && invalid >= 0) {
      this.editError = `«${this.components[invalid].item.name}» — укажите расход больше нуля, до 6 знаков после запятой.`;
      return;
    }

    if (!this.editing && !this.tags.add()) return;
    this.isSavingEdit = true;
    this.editError = "";
    const description = this.description.trim();
    const result = this.editing
      ? this.editingDescription
        ? await recipeRepository.updateDescription(this.editing.id, description)
        : await recipeRepository.updatePrice(this.editing.id, salePrice)
      : await recipeRepository.create({ name, description, tags: this.tags.selected, salePrice, components });
    runInAction(() => {
      this.isSavingEdit = false;
      result.fold(
        () => {
          this.modalCancel();
          if (!this.editing) this.search.reset();
          this.page = null;
          void this.load(this.editing ? this.requestedPage : 1);
        },
        error => { this.editError = error; },
      );
    });
  }
}
