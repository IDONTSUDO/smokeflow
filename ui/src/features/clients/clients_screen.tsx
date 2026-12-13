import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { PhoneInput } from "../../core/ui/input/phone_input";
import { CrudPage } from "../../core/ui/page/crud_page";
import { clientFields, contacts, flags, preferences, type Client } from "./clients_model";
import { ClientsStore } from "./clients_store";

export const ClientsScreenPath = "/clients";

const columns = clientFields.map(({ value, label }) => ({ name: value, replace: label }));

export const ClientsScreen = observer(() => {
  const [store] = useState(() => new ClientsStore());
  useEffect(() => { void store.load(); }, [store]);

  return (
    <CrudPage
      feature="clients"
      pageName="Клиенты"
      store={store}
      defaultHiddenColumns={["id", ...[...flags, ...preferences].map(field => field.value), "createDate"]}
      replacedColumns={columns}
      mappedColumns={[
        ...[...contacts, ...preferences].map(({ value }) => ({ name: value, mapper: (text: string | null) => text || "—" })),
        ...flags.map(({ value }) => ({ name: value, mapper: (enabled: boolean) => enabled ? "Да" : "Нет" })),
        { name: "createDate", mapper: (date: string) => new Date(date).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" }) },
      ]}
      addingColumns={[{
        name: "Действия",
        jsx: (client: Client) => (
          <div style={{ display: "flex", gap: 10 }}>
            <button type="button" onClick={() => store.open(client)}
              style={{ border: 0, background: "transparent", color: "#1d4ed8", cursor: "pointer" }}>Изменить</button>
            <button type="button" onClick={() => store.open(client, true)}
              style={{ border: 0, background: "transparent", color: "#b42318", cursor: "pointer" }}>Удалить</button>
          </div>
        ),
      }]}
      searchInput={store.searchingFlag ? (
          <select aria-label="Значение статуса" value={store.search.query}
            onChange={event => store.search.setQuery(event.target.value)}
            style={{ width: "100%", minWidth: 0, padding: 8, background: "white", border: "1px solid #e2e8f0", borderRadius: 6 }}>
            <option value="">Все</option>
            <option value="true">Да</option>
            <option value="false">Нет</option>
          </select>
        ) : store.search.field === "createDate" ? (
          <input type="date" aria-label="Дата создания" value={store.search.query}
            onChange={event => store.search.setQuery(event.target.value)}
            style={{ width: "100%", minWidth: 0, padding: 8, border: "1px solid #e2e8f0", borderRadius: 6 }} />
        ) : undefined}
      tableStatus={<>
        {store.isLoading && <p role="status">Загружаем клиентов…</p>}
        {store.loadError && <p role="alert">{store.loadError} <button type="button" onClick={store.retry}>Повторить</button></p>}
      </>}
      modalLabelledBy="client-title"
      modalStyle={{ width: "min(540px, calc(100% - 32px))", maxHeight: "calc(100% - 32px)", boxSizing: "border-box" }}
      editableComponent={
        <form onSubmit={event => { event.preventDefault(); void store.submit(); }}>
          <h2 id="client-title" style={{ margin: "0 0 16px", fontSize: 19 }}>{store.title}</h2>
          {store.deleting ? (
            <p style={{ overflowWrap: "anywhere" }}>Клиент «{store.selectedName}» будет удалён без возможности восстановления.</p>
          ) : (
            <fieldset disabled={store.isSavingEdit} style={{ display: "grid", gap: 12, margin: 0, padding: 0, border: 0, minWidth: 0 }}>
              {store.creating && <small style={{ color: "#475569" }}>Заполните ФИО или телефон. Можно указать оба поля.</small>}
              <div style={{ display: "grid", gap: 12, gridTemplateColumns: "repeat(auto-fit, minmax(min(100%, 190px), 1fr))" }}>
                {store.formContacts.map(({ value, label }) => (
                  <label key={value} style={{ display: "grid", gap: 4, gridColumn: store.creating || value === "fullName" ? "1 / -1" : undefined }}>
                    {label}
                    {value === "phone" ? (
                      <PhoneInput value={store.phoneText} onChange={store.setPhone} />
                    ) : (
                      <input type="text" autoFocus={value === "fullName"}
                        value={store.draft[value] ?? ""} onChange={event => store.setField(value, event.target.value)}
                        style={{ minWidth: 0, padding: 8, border: "1px solid #b8c7da", borderRadius: 6 }} />
                    )}
                  </label>
                ))}
              </div>
              {preferences.map(({ value, label, maxLength }) => (
                <label key={value} style={{ display: "grid", gap: 4 }}>
                  {label}
                  <textarea rows={value === "staffComment" ? 3 : 1} maxLength={maxLength}
                    value={store.draft[value] ?? ""} onChange={event => store.setField(value, event.target.value)}
                    style={{ minWidth: 0, padding: 8, border: "1px solid #b8c7da", borderRadius: 6, font: "inherit", resize: "vertical" }} />
                </label>
              ))}
              <section style={{ padding: 12, borderRadius: 8, background: "#f1f5f9", display: "grid", gap: 8 }}>
                <strong>Посещения и заказы</strong>
                {(store.creating || store.history) && <>
                  <div>Последнее посещение — {store.history?.lastVisit
                    ? new Date(store.history.lastVisit).toLocaleDateString("ru-RU", { timeZone: "Europe/Moscow" })
                    : "пока не было"}</div>
                  <div>Количество посещений — {store.history?.visitCount ?? 0}</div>
                  {store.history?.orders.length ? (
                    <details>
                      <summary style={{ cursor: "pointer" }}>История заказов</summary>
                      {store.history.orders.map(order => (
                        <div key={order.id} style={{ padding: "10px 0", borderTop: "1px solid #cbd5e1", overflowWrap: "anywhere" }}>
                          <strong>№ {order.id} · Стол {order.visit.number}</strong>
                          <div>{new Date(order.createdAt).toLocaleString("ru-RU", {
                            timeZone: "Europe/Moscow", dateStyle: "short", timeStyle: "short",
                          })}</div>
                          {order.lines.map((line, index) => (
                            <div key={index}>{line.name} × {line.quantity} {line.unit}</div>
                          ))}
                        </div>
                      ))}
                      {store.history.hasMore && !store.historyError && (
                        <button type="button" disabled={store.loadingHistory} onClick={store.loadHistory}>Показать ещё</button>
                      )}
                    </details>
                  ) : <small>Заказов пока нет.</small>}
                </>}
                {store.loadingHistory && <span role="status">Загружаем историю…</span>}
                {store.historyError && <div role="alert">{store.historyError} <button type="button" onClick={store.loadHistory}>Повторить</button></div>}
              </section>
            </fieldset>
          )}
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 20 }}>
            <button type="button" disabled={store.isSavingEdit} onClick={store.modalCancel}
              style={{ background: "white", border: "1px solid #cbd5e1", borderRadius: 6, padding: "8px 12px", cursor: "pointer" }}>Отмена</button>
            <button type="submit" disabled={store.isSavingEdit}
              style={{ background: store.deleting ? "#b42318" : "#1d4ed8", color: "white", border: 0, borderRadius: 6, padding: "8px 12px", cursor: "pointer" }}>
              {store.isSavingEdit ? "Подождите…" : store.deleting ? "Удалить" : "Сохранить"}
            </button>
          </div>
        </form>
      }
    />
  );
});
