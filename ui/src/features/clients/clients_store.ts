import { CrudSearchStore } from "../../core/store/crud_search_store";
import { Result } from "../../core/helper/result";
import { makeAutoObservable, runInAction } from "mobx";
import { clientsRepository } from "./clients_http_repository";
import { clientFields, contacts, flags, preferences, type ClientHistory, type Client, type ClientInput, type ClientSearch, type ClientsPage } from "./clients_model";

const emptyClient = (): ClientInput => ({
  strengthPreference: null, favoriteFlavors: null, excludedFlavors: null, staffComment: null,
  fullName: null, phone: null, telegrammMessengerUserName: null, maxMessengerUserName: null,
  isTelegrammMessengerIntegrate: false, isMaxMessengerIntegrate: false, isBlockMessages: false,
  userIsBlockBotTelegramm: false, userIsBlockBotMax: false,
});

export class ClientsStore {
  page: ClientsPage | null = null;
  isLoading = false;
  isSavingEdit = false;
  isModalOpen = false;
  editError = "";
  loadError = "";
  readonly search = new CrudSearchStore<ClientSearch["field"]>(
    () => {
      this.page = null;
      void this.load(1);
    },
    () => this.isLoading || this.isSavingEdit,
    column => clientFields.find(field => field.value === column.value),
    (field, query) => {
      if (field === "id" && query && (!/^[1-9][0-9]*$/.test(query) || Number(query) > 2147483647)) {
        return Result.error("Введите положительный числовой ID клиента.");
      }
      return Result.ok(field === "phone"
        ? query.replace(/[()\s-]/g, "").replace(/^8(?=\d{10}$)/, "+7") : query);
    },
  );
  private requestedPage = 1;
  private selected: Client | null = null;
  deleting = false;
  draft = emptyClient();

  constructor() {
    makeAutoObservable(this, {}, { autoBind: true });
  }

  models() {
    return this.page?.data;
  }

  async load(page = this.requestedPage) {
    if (this.isLoading) return;
    this.requestedPage = page;
    this.isLoading = true;
    this.loadError = "";
    const result = await clientsRepository.read(page, this.search.active);
    runInAction(() => {
      this.isLoading = false;
      result.fold(
        data => { this.page = data; },
        error => { this.loadError = error; },
      );
    });
  }

  retry() {
    void this.load();
  }

  selectPage(page: number) {
    if (!this.isSavingEdit) void this.load(page);
  }

  get searchingFlag() {
    return flags.some(field => field.value === this.search.field);
  }

  history: ClientHistory | null = null;
  historyError = "";
  loadingHistory = false;
  private historyPage = 0;
  private historyRequest = 0;

  async loadHistory() {
    if (!this.selected || this.loadingHistory) return;
    const request = ++this.historyRequest;
    this.loadingHistory = true;
    this.historyError = "";
    const result = await clientsRepository.history(this.selected.id, this.historyPage + 1);
    runInAction(() => {
      if (request !== this.historyRequest) return;
      this.loadingHistory = false;
      result.fold(
        data => {
          this.history = { ...data, orders: [...(this.history?.orders ?? []), ...data.orders] };
          this.historyPage++;
        },
        error => { this.historyError = error; },
      );
    });
  }

  modalShow() {
    this.open(null);
  }

  open(client: Client | null, deleting = false) {
    if (this.isSavingEdit || this.isLoading) return;
    this.selected = client;
    this.historyRequest++;
    this.historyPage = 0;
    this.history = null;
    this.historyError = "";
    this.loadingHistory = false;
    if (client && !deleting) void this.loadHistory();
    this.deleting = deleting;
    this.draft = emptyClient();
    if (client) {
      const { id, createDate, ...fields } = client;
      this.draft = fields;
    }
    this.editError = "";
    this.isModalOpen = true;
  }

  get phoneText() {
    const phone = this.draft.phone ?? "";
    if (!/^\+7\d{0,10}$/.test(phone)) return phone;
    const digits = phone.slice(2);
    return "+7" + (digits ? " (" + digits.slice(0, 3) : "")
      + (digits.length > 3 ? ") " + digits.slice(3, 6) : "")
      + (digits.length > 6 ? "-" + digits.slice(6, 8) : "")
      + (digits.length > 8 ? "-" + digits.slice(8) : "");
  }

  setPhone(text: string) {
    const digits = text.replace(/\D/g, "");
    const local = digits.length === 10 && !text.startsWith("+")
      ? digits : digits.replace(/^[78]/, "");
    const cleared = !digits || (this.phoneText.length > text.length && !local);
    this.setField("phone", cleared ? null : "+7" + local.slice(0, 10));
  }

  get creating() {
    return this.selected === null;
  }

  get formContacts() {
    return this.creating
      ? contacts.filter(({ value }) => value === "fullName" || value === "phone")
      : contacts;
  }

  get title() {
    return this.deleting ? "Удалить клиента?" : this.selected ? "Редактирование клиента" : "Новый клиент";
  }

  get selectedName() {
    return contacts.map(({ value }) => this.selected?.[value]).find(Boolean) || `№ ${this.selected?.id}`;
  }

  modalCancel() {
    if (!this.isSavingEdit) this.isModalOpen = false;
  }

  setField<K extends keyof ClientInput>(field: K, value: ClientInput[K]) {
    this.draft[field] = value;
    this.editError = "";
  }

  async submit() {
    if (this.isSavingEdit || !this.isModalOpen || this.isLoading) return;
    const input = { ...this.draft };
    for (const { value } of [...contacts, ...preferences]) input[value] = input[value]?.trim() || null;
    if (!this.deleting && input.phone && input.phone !== this.selected?.phone && !/^\+7\d{10}$/.test(input.phone)) {
      this.editError = "Введите 10 цифр после +7 или очистите поле телефона.";
      return;
    }
    if (!this.deleting && !this.formContacts.some(({ value }) => input[value])) {
      this.editError = this.creating ? "Укажите ФИО или телефон." : "Укажите имя или хотя бы один контакт клиента.";
      return;
    }
    this.editError = "";
    this.isSavingEdit = true;
    const result = this.deleting && this.selected
      ? await clientsRepository.remove(this.selected.id)
      : await clientsRepository.save(this.selected?.id ?? null, input);
    runInAction(() => {
      this.isSavingEdit = false;
      result.fold(
        () => {
          this.isModalOpen = false;
          if (!this.selected) {
            this.search.reset();
          }
          const page = this.selected ? this.page?.currentPage ?? 1 : 1;
          const lastRow = this.deleting && this.page?.data.length === 1;
          this.page = null;
          void this.load(lastRow ? Math.max(1, page - 1) : page);
        },
        error => { this.editError = error; },
      );
    });
  }
}
