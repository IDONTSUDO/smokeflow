import {
  makeAutoObservable, runInAction,
} from 'mobx';

import { storageRepository } from './storage_http_repository';
import type {
  StorageDraft, StoragePage, StorageSearch,
} from './storage_model';
import { storageSearchFields } from './storage_model';

const emptyDraft = (): StorageDraft => ({
  name: '', unitsOfMeasurement: '', initialBalance: '0', unitCost: '0',
});

const isValidInteger = (value: string) =>
  /^[0-9]+$/.test(value) && Number(value) <= 2147483647;

export class StorageStore {
  draft = emptyDraft();
  page: StoragePage | null = null;
  requestedPage = 1;
  searchField: StorageSearch['field'] = 'name';
  searchQuery = '';
  searchError = '';
  activeSearch: StorageSearch | null = null;
  isLoading = false;
  isSavingEdit = false;
  isModalOpen = false;
  loadError = '';
  editError = '';
  message = '';

  units: string[] = [];
  unitsOpen = false;
  unitStatus: 'idle' | 'searching' | 'ready' | 'saving' | 'error' = 'idle';
  unitError = '';
  private unitRequest = 0;

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  modalShow() {
    if (this.isSavingEdit) return;
    this.closeUnits();
    this.units = [];
    this.unitStatus = 'idle';
    this.unitError = '';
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
    if (key === 'unitsOfMeasurement') void this.searchUnits();
    this.editError = '';
    this.message = '';
  }

  get unitName() {
    return this.draft.unitsOfMeasurement.trim();
  }

  unitQuery = '';
  private recentUnits: string[] = [];

  get canAddUnit() {
    return this.unitStatus === 'ready' && this.unitQuery === this.unitName && this.unitName.length > 0
      && !this.units.some(unit => unit.toLowerCase() === this.unitName.toLowerCase());
  }

  closeUnits() {
    this.unitsOpen = false;
    this.unitRequest++;
  }

  selectUnit(name: string) {
    this.closeUnits();
    this.draft.unitsOfMeasurement = name;
    this.editError = '';
  }

  toggleUnits() {
    if (this.unitsOpen) this.closeUnits();
    else void this.searchUnits('');
  }

  async searchUnits(query = this.unitName) {
    this.unitsOpen = true;
    this.unitQuery = query;
    const request = ++this.unitRequest;
    this.units = this.recentUnits.filter(unit => unit.toLowerCase().includes(query.toLowerCase()));
    this.unitError = '';
    this.unitStatus = 'searching';
    await new Promise(resolve => setTimeout(resolve, 200));
    if (request !== this.unitRequest || !this.isModalOpen) return;
    const result = await storageRepository.searchUnits(query);
    runInAction(() => {
      if (request !== this.unitRequest) return;
      result.fold(
        ({ units }) => {
          this.recentUnits = [...new Set([...units, ...this.recentUnits])].slice(0, 40);
          this.units = units;
          this.unitStatus = 'ready';
        },
        (error) => {
          this.unitError = error;
          this.unitStatus = 'error';
        },
      );
    });
  }

  async addUnit() {
    if (!this.canAddUnit || this.isSavingEdit) return;
    this.unitStatus = 'saving';
    this.isSavingEdit = true;
    const result = await storageRepository.createUnit(this.unitName);
    runInAction(() => {
      this.isSavingEdit = false;
      result.fold(
        ({ name }) => {
          this.selectUnit(name);
          this.units = [name];
          this.recentUnits = [name, ...this.recentUnits.filter(unit => unit !== name)].slice(0, 40);
          this.unitError = '';
        },
        (error) => { this.unitError = error; this.unitsOpen = true; },
      );
      this.unitStatus = 'ready';
    });
  }

  models() {
    return this.page?.data;
  }

  selectPage(page: number) {
    if (!this.isSavingEdit) void this.load(page);
  }

  setSearchField(value: string) {
    const field = storageSearchFields.find(({ value: key }) => key === value);
    if (field) this.searchField = field.value;
  }

  setSearchQuery(value: string) {
    this.searchQuery = value;
    this.searchError = '';
  }

  search() {
    if (this.isLoading || this.isSavingEdit) return;
    const query = this.searchQuery.trim();
    if (query.length > 200) {
      this.searchError = 'Введите не более 200 символов.';

      return;
    }

    this.searchError = '';
    this.activeSearch = query ? { field: this.searchField, query } : null;
    this.page = null;
    void this.load(1);
  }

  async load(page = this.requestedPage) {
    if (this.isLoading) return;
    this.isLoading = true;
    this.loadError = '';
    this.requestedPage = page;
    const result = this.activeSearch
      ? await storageRepository.search(page, this.activeSearch)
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
    this.isSavingEdit = true;
    const result = await storageRepository.create({
      name, unitsOfMeasurement,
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
    runInAction(() => { this.isSavingEdit = false; });
  }
};
