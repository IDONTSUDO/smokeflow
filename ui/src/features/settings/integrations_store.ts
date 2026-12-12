import {
 makeAutoObservable, runInAction,
} from 'mobx';

import type { MessengerProvider } from './integrations_repository';
import { integrationsRepository } from './integrations_repository';

export const IntegrationStore = class IntegrationStore {
  chatId = '';
  token = '';
  hasToken = false;
  removeToken = false;
  loading = false;
  ready = false;
  saving = false;
  message = '';
  error = '';

  readonly provider: MessengerProvider;

  constructor(provider: MessengerProvider) {
    this.provider = provider;
    makeAutoObservable(this, {}, { autoBind: true });
  }

  async load() {
    if (this.loading || this.ready) return;
    this.loading = true;
    this.error = '';
    const result = await integrationsRepository.read(this.provider);
    runInAction(() => {
      this.loading = false;
      result.fold(
        ({ chatId, hasToken }) => {
          this.chatId = chatId;
          this.hasToken = hasToken;
          this.ready = true;
        },
        (error) => { this.error = error; },
      );
    });
  }

  setChatId(value: string) {
    this.chatId = value;
    this.clearFeedback();
  }

  setToken(value: string) {
    this.token = value;
    this.clearFeedback();
  }

  setRemoveToken(value: boolean) {
    this.removeToken = value;
    this.clearFeedback();
  }

  private clearFeedback() {
    this.message = '';
    this.error = '';
  }

  async save() {
    if (!this.ready || this.saving) return;
    this.clearFeedback();

    const chatId = this.chatId.trim();
    const chatPattern = this.provider === 'telegram' ? /^(?:-?[0-9]{1,19}|@[a-zA-Z0-9_]{1,64})$/ : /^-?[0-9]{1,19}$/;
    if (chatId && !chatPattern.test(chatId)) {
      this.error = this.provider === 'telegram'
        ? 'Введите числовой ID чата или имя в формате @username.'
        : 'Введите числовой ID чата или канала.';

      return;
    }

    const token = this.token.trim();
    if (!this.removeToken && (/\s/.test(token) || token.length > 512)) {
      this.error = 'Введите токен длиной до 512 символов без пробелов.';

      return;
    }

    this.saving = true;
    const result = await integrationsRepository.save(this.provider, {
      chatId, token: this.removeToken ? '' : token || undefined,
    });
    runInAction(() => {
      this.saving = false;
      result.fold(
        (saved) => {
          this.chatId = saved.chatId;
          this.hasToken = saved.hasToken;
          this.token = '';
          this.removeToken = false;
          this.message = 'Настройки сохранены.';
        },
        (error) => { this.error = error; },
      );
    });
  }
};
