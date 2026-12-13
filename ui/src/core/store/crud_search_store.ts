import { makeAutoObservable } from "mobx";
import { Result } from "../helper/result";

type SearchOption<K extends string = string> = { value: K; label: string };
export type CrudFilter<K extends string = string> = { field: K; query: string };

export class CrudSearchStore<K extends string = string> {
  options: SearchOption<K>[] = [];
  field: K | undefined;
  query = "";
  error = "";
  active: CrudFilter<K> | null = null;
  private reloadPending = false;

  constructor(
    private readonly reload: () => void,
    private readonly busy: () => boolean,
    private readonly resolve: (column: SearchOption) => SearchOption<K> | undefined,
    private readonly normalize: (field: K, query: string) => Result<string, string> = (_, query) => Result.ok(query),
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  sync(visible: SearchOption[]) {
    const options = visible.flatMap(column => this.resolve(column) ?? []);
    if (options.length !== this.options.length || options.some(({ value, label }, index) =>
      this.options[index].value !== value || this.options[index].label !== label)) {
      this.options = options;
    }
    if (!options.some(option => option.value === this.field)) {
      this.field = options[0]?.value;
      this.setQuery("");
    }
    if (this.active && !options.some(option => option.value === this.active?.field)) {
      this.active = null;
      this.reloadPending = true;
    }
    if (this.reloadPending && !this.busy()) {
      this.reloadPending = false;
      this.reload();
    }
  }

  setField(value: string) {
    const option = this.options.find(option => option.value === value);
    if (!option || option.value === this.field) return;
    this.field = option.value;
    this.setQuery("");
  }

  setQuery(query: string) {
    this.query = query;
    this.error = "";
  }

  reset() {
    this.setQuery("");
    this.active = null;
    this.reloadPending = false;
  }

  submit() {
    const field = this.field;
    if (!field || this.busy() || !this.options.some(option => option.value === field)) return;
    this.normalize(field, this.query.trim()).fold(query => {
      if (query.length > 200) {
        this.error = "Введите не более 200 символов.";
        return;
      }
      this.error = "";
      this.active = query ? { field, query } : null;
      this.reload();
    }, error => { this.error = error; });
  }
}
