import { TimerPanel } from "./timer_panel";
import { BillEditor } from "./bill_editor";
import { observer } from "mobx-react-lite";
import { useLayoutEffect, useRef } from "react";
import type { WaiterShiftStore } from "./waiter_shift_store";

export const TablePanel = observer(({ store }: { store: WaiterShiftStore }) => {
  const dialog = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => { dialog.current?.showModal(); }, []);
  const visit = store.visit;
  if (!visit) return null;

  return (
    <dialog ref={dialog} aria-labelledby="table-title" onCancel={event => {
      event.preventDefault();
      if (!store.loading) store.dismiss();
    }} style={{ width: "min(620px, 90vw)", maxHeight: "88dvh", padding: 0, border: 0, borderRadius: 16,
      color: "#17243a", boxShadow: "0 16px 64px #17243a40", fontFamily: "Manrope, system-ui, sans-serif" }}>
      <fieldset disabled={store.loading} style={{ border: 0, margin: 0, padding: 20, minWidth: 0 }}>
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <h2 id="table-title" style={{ margin: 0, fontSize: 21 }}>Стол {visit.number} · Этаж {visit.floor}</h2>
          <button type="button" onClick={store.dismiss}>К плану</button>
        </div>
        {store.error && <p role="alert" style={{ color: "#b42318" }}>{store.error}</p>}
        <TimerPanel store={store} />
        {store.due.filter(v => v.id !== visit.id).map(v => <p role="alert" key={v.id} style={{ color: "#b42318" }}>Этаж {v.floor}, стол {v.number} — {store.timerDescription(v)}</p>)}
        {store.splitting ? <BillEditor store={store} /> : store.closing ? (
          <>
            <p>Освободить стол? Заказы сохранятся в базе. Списанные товары останутся списанными.</p>
            <button onClick={store.close}>Освободить стол</button>{" "}
            <button onClick={() => store.setClosing(false)}>Отмена</button>
          </>
        ) : (
          <>
            {!store.editing && (
              <>
                <h3>Новый заказ</h3>
                <input type="search" aria-label="Поиск позиций" placeholder="Найти товар или рецепт" value={store.query}
                  onChange={event => store.setQuery(event.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", border: "1px solid #ccd6e3", borderRadius: 8, padding: 10 }} />
                <div style={{ maxHeight: 180, overflowY: "auto", marginTop: 8 }}>
                  {!store.matches.length && <p>Нет доступных позиций</p>}
                  {store.matches.map(item => (
                    <button key={item.kind + item.id} onClick={() => store.change(item, 1)}
                      style={{ display: "flex", gap: 12, justifyContent: "space-between", alignItems: "center",
                        width: "100%", padding: 10, cursor: "pointer", textAlign: "left", background: "#f4f8fc",
                        color: "inherit", border: 0, marginBottom: 4, borderRadius: 8 }}>
                      <span>{item.name}<small style={{ display: "block", color: "#475b77" }}>
                        {item.kind === "recipe" ? "Рецепт" : "Склад"} · Доступно {store.available(item)} {item.unit}
                      </small></span>
                      <span style={{ fontSize: 20, color: "#2563eb" }}>+</span>
                    </button>
                  ))}
                </div>
                {store.lines.map(line => (
                  <div key={line.kind + line.id} style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 10 }}>
                    <span style={{ flex: 1 }}>{line.name}</span>
                    <button aria-label={`Уменьшить ${line.name}`} onClick={() => store.change(line, -1)}>−</button>
                    <input aria-label={`Количество — ${line.name}`} type="number" min={1} step={1} value={line.quantity}
                      onFocus={event => event.target.select()}
                      onChange={event => store.setQuantity(line, event.target.valueAsNumber)}
                      style={{ width: 70, padding: 6, border: "1px solid #ccd6e3", borderRadius: 6 }} />
                    {line.unit}
                    <button aria-label={`Добавить ${line.name}`} disabled={store.available(line) <= 0}
                      onClick={() => store.change(line, 1)}>+</button>
                  </div>
                ))}
              </>
            )}
            <h3>{store.editing ? `Гости заказа №${store.editing}` : "Гости"}</h3>
            <details open={store.editing !== null}>
              <summary style={{ cursor: "pointer" }}>
                {store.clientIds.length ? `Выбрано клиентов — ${store.clientIds.length}` : "Неизвестные гости · Выбрать клиентов"}
              </summary>
              <input type="search" aria-label="Поиск гостей" placeholder="Имя или телефон" value={store.guestQuery}
                onChange={event => store.setGuestQuery(event.target.value)} style={{ width: "100%", padding: 8, marginTop: 10 }} />
              <div style={{ maxHeight: 140, overflowY: "auto" }}>
                {store.visibleClients.map(client => (
                  <label key={client.id} style={{ display: "block", padding: "6px 0", cursor: "pointer" }}>
                    <input type="checkbox" checked={store.clientIds.includes(client.id)} onChange={() => store.toggleGuest(client.id)} />
                    {client.label}
                  </label>
                ))}
                {!store.visibleClients.length && <p>Клиенты не найдены</p>}
              </div>
            </details>
            <button disabled={!store.editing && !store.lines.length} onClick={store.submit}
              style={{ padding: "12px 18px", margin: "16px 8px 0 0", borderRadius: 8, border: 0, cursor: "pointer",
                background: store.editing || store.lines.length ? "#2563eb" : "#657995", color: "white", fontWeight: 600 }}>
              {store.editing ? "Сохранить гостей" : "Оформить и списать со склада"}
            </button>
            {store.editing ? <button onClick={() => store.edit()}>Отмена</button> : (
              <>
                <h3>Заказы стола ({visit.orders.length})</h3>
                {visit.orders.map(order => (
                  <article key={order.id} style={{ padding: "12px 0", borderTop: "1px solid #dce5f0" }}>
                    <strong>Заказ №{order.id}</strong>
                    {order.bills.length ? store.receipts(order).map((bill, index) => (
                      <div key={index} style={{ padding: 8, background: "#f1f5f9", borderRadius: 8, marginTop: 6 }}>
                        <strong>Чек {index + 1} · {bill.seat ? `Место ${bill.seat}` : "Без места"}</strong>
                        {bill.lines.map(line => <div key={line.kind + line.id}>{line.name} × {line.quantity} {line.unit}</div>)}
                      </div>
                    )) : order.lines.map(line => <div key={line.kind + line.id}>{line.name} × {line.quantity} {line.unit}</div>)}
                    <p style={{ margin: "6px 0" }}>{store.guestNames(order)}</p>
                    <button disabled={store.cart.size > 0} onClick={() => store.split(order)} style={{ marginRight: 8 }}>
                      {order.bills.length ? "Изменить чеки" : "Разделить на чеки"}
                    </button>
                    <button disabled={store.cart.size > 0} onClick={() => store.edit(order)}>Изменить гостей</button>
                  </article>
                ))}
                <button disabled={store.cart.size > 0} onClick={() => store.setClosing(true)}
                  style={{ marginTop: 12, padding: 10, color: "#9a3412", background: "#fff7ed", border: 0, borderRadius: 8 }}>
                  Освободить стол
                </button>
              </>
            )}
          </>
        )}
      </fieldset>
    </dialog>
  );
});
