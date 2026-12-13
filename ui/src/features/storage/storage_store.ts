import { CrudSearchStore } from '../../core/store/crud_search_store';
import {
  makeAutoObservable, runInAction,
} from 'mobx';

import { CatalogStore } from './catalog_store';
import { storageRepository } from './storage_http_repository';
import type {
  StorageDraft, StoragePage, StorageSearch,
} from './storage_model';
import { storageSearchFields } from './storage_model';

const emptyDraft = (): StorageDraft => ({
  name: '', productType: '', unitsOfMeasurement: '', initialBalance: '0', unitCost: '0',
});

const isValidInteger = (value: string) =>
  /^[0-9]+$/.test(value) && Number(value) <= 2147483647;

export class StorageStore {
  draft = emptyDraft();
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
    if (this.isSavingEdit) return;
    Object.values(this.catalogs).forEach(catalog => catalog.close());
    this.draft = emptyDraft();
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

  async create() {
    if (!this.isModalOpen || this.isSavingEdit || this.isLoading) return;
    this.message = '';
    const name = this.draft.name.trim();
    const unitsOfMeasurement = this.draft.unitsOfMeasurement.trim();
    const { initialBalance, unitCost } = this.draft;

    if (!name || name.length > 200
      || !unitsOfMeasurement || unitsOfMeasurement.length > 50) {
      this.editError = 'Укажите наименование и единицу измерения.';

      return;
    }

    if (!isValidInteger(initialBalance) || !isValidInteger(unitCost)) {
      this.editError = 'Введите остаток и себестоимость целыми числами от 0 до 2 147 483 647.';

      return;
    }

    this.editError = '';
    this.savingItem = true;
    const result = await storageRepository.create({
      name, unitsOfMeasurement, productType: this.draft.productType.trim(),
      initialBalance: Number(initialBalance), unitCost: Number(unitCost),
    });

    await result.fold(
      async () => {
        runInAction(() => {
          this.isModalOpen = false;
          this.message = 'Позиция добавлена.';
        });
        await this.load(1);
      },
      async (error) => { runInAction(() => { this.editError = error; }); },
    );
    runInAction(() => { this.savingItem = false; });
  }
};
