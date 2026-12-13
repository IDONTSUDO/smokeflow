import { makeAutoObservable, runInAction } from "mobx";
import { recipeRepository } from "./recipe_http_repository";

export class RecipeTagsStore {
  selected: string[] = [];
  input = "";
  suggestions: string[] = [];
  error = "";
  private request = 0;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  reset() {
    this.selected = [];
    this.setInput("");
  }

  setInput(value: string) {
    this.request++;
    this.input = value;
    this.suggestions = [];
    this.error = "";
    if (value.trim() && !/[,/]/.test(value)) void this.suggest();
  }

  async suggest() {
    const query = this.input.trim();
    if (query.length > 50 || /[,/]/.test(query)) return;
    const request = ++this.request;
    await new Promise(resolve => setTimeout(resolve, 200));
    if (request !== this.request) return;
    const result = await recipeRepository.tags(query);
    runInAction(() => {
      if (request !== this.request) return;
      result.fold(
        tags => { this.suggestions = tags.filter(tag => !this.selected.includes(tag)); },
        error => { this.error = error; },
      );
    });
  }

  add(text = this.input) {
    const tags = text.split(/[,/]/).map(tag => tag.trim().replace(/\s+/g, " ").toLowerCase()).filter(Boolean);
    if (tags.some(tag => tag.length > 50)) {
      this.error = "В одном теге должно быть не более 50 символов.";
      return false;
    }
    this.selected = [...new Set([...this.selected, ...tags])];
    this.setInput("");
    return true;
  }

  remove(name: string) {
    this.selected = this.selected.filter(tag => tag !== name);
  }
}
