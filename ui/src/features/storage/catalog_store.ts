import { makeAutoObservable, runInAction } from 'mobx';
import { storageRepository } from './storage_http_repository';
import type { CatalogField } from './storage_model';

export class CatalogStore {
  options: string[] = [];
  open = false;
  status: 'idle' | 'searching' | 'ready' | 'saving' | 'error' = 'idle';
  error = '';
  query = '';
  private request = 0;
  private recent: string[] = [];

  constructor(
    readonly field: CatalogField,
    private readonly read: () => string,
    private readonly write: (value: string) => void,
  ) {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  get value() {
    return this.read();
  }

  get name() {
    return this.value.trim();
  }

  get canAdd() {
    return this.status === 'ready' && this.query === this.name && this.name.length > 0
      && !this.options.some(item => item.toLowerCase() === this.name.toLowerCase());
  }

  close() {
    this.open = false;
    this.request++;
  }

  select(name: string) {
    this.close();
    this.write(name);
  }

  change(value: string) {
    this.write(value);
    void this.search();
  }

  toggle() {
    if (this.open) this.close();
    else void this.search('');
  }

  async search(query = this.name) {
    this.open = true;
    this.query = query;
    const request = ++this.request;
    this.options = this.recent.filter(item => item.toLowerCase().includes(query.toLowerCase()));
    this.error = '';
    this.status = 'searching';
    await new Promise(resolve => setTimeout(resolve, 200));
    if (request !== this.request) return;
    const result = await storageRepository.searchCatalog(this.field, query);
    runInAction(() => {
      if (request !== this.request) return;
      result.fold(
        options => {
          this.recent = [...new Set([...options, ...this.recent])].slice(0, 40);
          this.options = options;
          this.status = 'ready';
        },
        error => {
          this.error = error;
          this.status = 'error';
        },
      );
    });
  }

  async add() {
    if (!this.canAdd) return;
    this.status = 'saving';
    const result = await storageRepository.createEntry(this.field, this.name);
    runInAction(() => {
      result.fold(
        ({ name }) => {
          this.select(name);
          this.recent = [name, ...this.recent.filter(item => item !== name)].slice(0, 40);
          this.error = '';
        },
        error => { this.error = error; this.open = true; },
      );
      this.status = 'ready';
    });
  }
}
