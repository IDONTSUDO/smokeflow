import { observer } from 'mobx-react-lite';
import {
  useEffect, useState,
} from 'react';

import type { MessengerProvider } from './integrations_repository';
import { IntegrationStore } from './integrations_store';

type MessengerFormProps = { provider: MessengerProvider; title: string };

const MessengerForm = observer(({ provider, title }: MessengerFormProps) => {
  const [store] = useState(() => new IntegrationStore(provider));
  useEffect(() => { void store.load(); }, [store]);

  return (
    <form onSubmit={(event) => { event.preventDefault(); void store.save(); }}
      style={{ padding: 16, border: '1px solid #dce5f0', borderRadius: 12, background: '#fff' }}>
      <h2 style={{ margin: '0 0 12px', fontSize: 18 }}>{title}</h2>
      {store.loading && <p role="status">Загружаем настройки…</p>}
      {store.ready && (
        <fieldset disabled={store.saving}
          style={{ display: 'grid', gap: 12, border: 0, padding: 0, margin: 0, minWidth: 0 }}>
          <label style={{ display: 'grid', gap: 4 }}>
            Токен бота
            <input type="password" autoComplete="new-password" value={store.token}
              disabled={store.removeToken}
              placeholder={store.hasToken ? 'Введите токен для замены' : 'Введите токен бота'}
              onChange={(event) => store.setToken(event.target.value)}
              style={{ padding: 8, border: '1px solid #b8c7da', borderRadius: 6, minWidth: 0 }} />
          </label>
          {store.hasToken && (
            <label style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <input type="checkbox"
                checked={store.removeToken}
                onChange={(event) => store.setRemoveToken(event.target.checked)}
              />
              Удалить сохранённый токен
            </label>
          )}
          <label style={{ display: 'grid', gap: 4 }}>
            ID чата или канала
            <input type="text" autoComplete="off"
              value={store.chatId}
              placeholder={provider === 'telegram' ? 'Числовой ID или @username' : 'Числовой ID'}
              onChange={(event) => store.setChatId(event.target.value)}
              style={{ padding: 8, border: '1px solid #b8c7da', borderRadius: 6, minWidth: 0 }} />
          </label>
          <button type="submit"
            style={{ justifySelf: 'start', padding: '8px 12px', border: 0, borderRadius: 8, color: '#fff', background: '#1d4ed8' }}>
            {store.saving ? 'Сохраняем…' : 'Сохранить'}
          </button>
        </fieldset>
      )}
      {store.error && <p role="alert" style={{ color: '#b91c1c' }}>{store.error}</p>}
      {store.error && !store.ready && <button type="button" onClick={store.load}>Повторить загрузку</button>}
      {store.message && <p role="status" style={{ color: '#166534' }}>{store.message}</p>}
    </form>
  );
});

export const ApiIntegrationsScreen = () => (
  <section aria-label="Интеграции с внешними API" style={{ display: 'grid', gap: 12, maxWidth: 600 }}>
    <p style={{ margin: 0, color: '#475b77' }}>Настройки общие для всех учётных записей.</p>
    <MessengerForm provider="telegram" title="Telegram-бот" />
    <MessengerForm provider="max" title="Бот MAX" />
  </section>
);
