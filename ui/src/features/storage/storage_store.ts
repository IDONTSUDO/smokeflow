import { CrudSearchStore } from '../../core/store/crud_search_store';
import {
  makeAutoObservable, runInAction,
} from 'mobx';

import { CatalogStore } from './catalog_store';
import { storageRepository } from './storage_http_repository';
import type {
  StorageDraft, StorageItem, StoragePage, StorageSearch,
} from './storage_model';
import { storageSearchFields } from './storage_model';

const emptyDraft = (): StorageDraft => ({
  name: '', category: '', brand: '', productType: '', unitsOfMeasurement: '', initialBalance: '0', unitCost: '0',
});

const isDecimal = (value: string) =>
  /^\d+(?:\.\d{1,6})?$/.test(value) && Number(value) <= 2147483647;

const isValidInteger = (value: string) =>
  /^[0-9]+$/.test(value) && Number(value) <= 2147483647;

export class StorageStore {
  draft = emptyDraft();
  editing: StorageItem | null = null;
  page: StoragePage | null = null;
  requestedPage = 1;
  readonly search = new CrudSearchStore<StorageSearch['field']>(
    () => {
      this.page = null;
      void this.load(1);
    },
    () => this.isLoading || this.isSavingEdit,
    column => storageSearchFields.find(field => field.value === column.value),
  );
  isLoading = false;
  private savingItem = false;
  isModalOpen = false;
  loadError = '';
  editError = '';
  message = '';

  readonly catalogs = {
    category: new CatalogStore('category', () => this.draft.category, value => this.setField('category', value)),
    brand: new CatalogStore('brand', () => this.draft.brand, value => this.setField('brand', value)),
    unitsOfMeasurement: new CatalogStore('unitsOfMeasurement', () => this.draft.unitsOfMeasurement,
      value => this.setField('unitsOfMeasurement', value)),
    productType: new CatalogStore('productType', () => this.draft.productType,
      value => this.setField('productType', value)),
  };

  get isSavingEdit() {
    return this.savingItem || Object.values(this.catalogs).some(catalog => catalog.status === 'saving');
  }

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  modalShow() {
    this.openForm(null);
  }

  edit(item: StorageItem) {
    this.openForm(item);
  }

  private openForm(item: StorageItem | null) {
    if (this.isSavingEdit) return;
    Object.values(this.catalogs).forEach(catalog => catalog.close());
    this.editing = item;
    this.draft = item ? {
      brand: item.brand ?? '',
      category: item.category ?? '',
      name: item.name, productType: item.productType ?? '', unitsOfMeasurement: item.unitsOfMeasurement,
      initialBalance: String(item.actualBalance), unitCost: String(item.unitCost),
    } : emptyDraft();
    this.editError = '';
    this.message = '';
    this.isModalOpen = true;
  }

  modalCancel() {
    if (!this.isSavingEdit) this.isModalOpen = false;
  }

  setField(key: keyof StorageDraft, value: string) {
    this.draft[key] = value;
    this.editError = '';
    this.message = '';
  }

  models() {
    return this.page?.data;
  }

  selectPage(page: number) {
    if (!this.isSavingEdit) void this.load(page);
  }

  async load(page = this.requestedPage) {
    if (this.isLoading) return;
    this.isLoading = true;
    this.loadError = '';
    this.requestedPage = page;
    const result = this.search.active
      ? await storageRepository.search(page, this.search.active)
      : await storageRepository.read(page);
    runInAction(() => {
      this.isLoading = false;
      result.fold(
        (data) => { this.page = data; },
        (error) => { this.loadError = error; },
      );
    });
  }

  async save() {
    if (!this.isModalOpen || this.isSavingEdit || this.isLoading) return;
    this.message = '';
    const name = this.draft.name.trim();
    const unitsOfMeasurement = this.draft.unitsOfMeasurement.trim();
    const balance = this.draft.initialBalance.trim().replace(',', '.');
    const cost = this.draft.unitCost.trim().replace(',', '.');
    const editing = this.editing;

    if (!name || name.length > 200
      || !unitsOfMeasurement || unitsOfMeasurement.length > 50) {
      this.editError = 'Укажите наименование и единицу измерения.';

      return;
    }

    if (editing ? !isDecimal(balance) : !isValidInteger(balance)) {
      this.editError = editing
        ? 'Укажите фактический остаток от 0 до 2 147 483 647, до 6 знаков после запятой.'
        : 'Начальный остаток должен быть целым числом от 0 до 2 147 483 647.';
      return;
    }
    if (!isDecimal(cost)) {
      this.editError = 'Укажите себестоимость от 0 до 2 147 483 647, до 6 знаков после запятой.';
      return;
    }

    this.editError = '';
    this.savingItem = true;
    const fields = {
      category: this.draft.category.trim(),
      brand: this.draft.brand.trim(),
      name, unitsOfMeasurement, productType: this.draft.productType.trim(), unitCost: Number(cost),
    };
    const result = editing
      ? await storageRepository.update({
        ...fields, id: editing.id, actualBalance: Number(balance), previousBalance: editing.actualBalance,
      })
      : await storageRepository.create({ ...fields, initialBalance: Number(balance) });

    await result.fold(
      async () => {
        runInAction(() => {
          this.isModalOpen = false;
          this.message = editing ? 'Изменения сохранены.' : 'Позиция добавлена.';
        });
        await this.load(editing ? this.requestedPage : 1);
      },
      async (error) => {
        runInAction(() => { this.editError = error; });
        if (editing) await this.load();
      },
    );
    runInAction(() => { this.savingItem = false; });
  }
};
