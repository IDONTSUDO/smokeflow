import { PanelButton, PanelIcon } from "./panel_controls";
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
    }} style={{ width: "min(640px, calc(100vw - 20px))", maxWidth: "none", maxHeight: "none", padding: 0,
      overflow: "hidden", border: 0, borderRadius: 20, background: "#fff", color: "#17243a", fontSize: 14,
      lineHeight: 1.45, boxShadow: "0 24px 90px #0f1f4438, 0 0 0 100vmax #0d1c362e", fontFamily: "Manrope, system-ui, sans-serif" }}>
      <fieldset disabled={store.loading} style={{ border: 0, margin: 0, padding: 0, minWidth: 0 }}>
        <div style={{ display: "flex", flexDirection: "column", maxHeight: "min(900px, 95dvh)", overflowWrap: "anywhere" }}>
          <header style={{ display: "flex", alignItems: "center", gap: 10, padding: "14px clamp(12px, 3vw, 22px)",
            borderBottom: "1px solid #e8edf5", flexShrink: 0 }}>
            <h2 id="table-title" style={{ margin: 0, fontSize: 21, fontWeight: 700, color: "#162542" }}>Стол {visit.number}</h2>
            <span style={{ padding: "4px 9px", fontSize: 12, fontWeight: 600, color: "#526583", background: "#eff3f9", borderRadius: 20 }}>
              Этаж {visit.floor}
            </span>
            <PanelButton onClick={store.dismiss} style={{ marginLeft: "auto" }}><PanelIcon name="back" />К плану</PanelButton>
          </header>
          <div style={{ overflowY: "auto", overscrollBehavior: "contain", scrollbarWidth: "thin", scrollbarColor: "#cbd6e6 transparent",
            padding: "16px clamp(12px, 3vw, 22px)" }}>
        {store.error && <p role="alert" style={{ color: "#b42318" }}>{store.error}</p>}
        <TimerPanel store={store} />
        {store.due.filter(v => v.id !== visit.id).map(v => <p role="alert" key={v.id} style={{ color: "#b42318" }}>Этаж {v.floor}, стол {v.number} — {store.timerDescription(v)}</p>)}
        {store.splitting ? <BillEditor store={store} /> : store.closing ? (
          <>
            <p>Освободить стол? Заказы сохранятся в базе. Списанные товары останутся списанными.</p>
            <PanelButton onClick={store.close}>Освободить стол</PanelButton>{" "}
            <PanelButton onClick={() => store.setClosing(false)}>Отмена</PanelButton>
          </>
        ) : (
          <>
            {!store.editing && (
              <>
                <h3 style={{ margin: "18px 0 10px", fontWeight: 700, fontSize: 17 }}>Новый заказ</h3>
                <div style={{ position: "relative" }}>
                  <span style={{ position: "absolute", top: 13, left: 13, color: "#7588a5", pointerEvents: "none" }}>
                    <PanelIcon name="search" />
                  </span>
                <input type="search" aria-label="Поиск позиций" placeholder="Найти товар или рецепт" value={store.query}
                  onChange={event => store.setQuery(event.target.value)}
                  style={{ width: "100%", boxSizing: "border-box", border: "1px solid #ccd6e3", borderRadius: 11, padding: "10px 12px 10px 40px", height: 44, fontSize: 16 }} />
                </div>
                <div style={{ maxHeight: "clamp(126px, 26dvh, 250px)", overflowY: "auto", marginTop: 10,
                  scrollbarWidth: "thin", scrollbarColor: "#cbd6e6 transparent", border: "1px solid #e4eaf3", borderRadius: 12 }}>
                  {!store.matches.length && <p style={{ margin: 16, color: "#586b87" }}>Нет доступных позиций</p>}
                  {store.matches.map(item => (
                    <PanelButton key={item.kind + item.id} onClick={() => store.change(item, 1)}
                      style={{ display: "flex", gap: 12, justifyContent: "space-between", alignItems: "center",
                        width: "100%", padding: "10px 12px", cursor: "pointer", textAlign: "left", background: "white",
                        color: "inherit", border: 0, borderBottom: "1px solid #edf1f7" }}>
                      <span style={{ display: "grid", placeItems: "center", flexShrink: 0, width: 36, height: 36, borderRadius: 11,
                        background: item.kind === "recipe" ? "#f1edff" : "#e2f7f1", color: item.kind === "recipe" ? "#704ac9" : "#11775e" }}>
                        <PanelIcon name={item.kind} />
                      </span>
                      <span style={{ flex: 1, fontSize: 14, minWidth: 0, overflowWrap: "anywhere" }}>{item.name}
                        <small style={{ display: "block", color: "#596c86", fontWeight: 400, marginTop: 4, fontSize: 12 }}>
                          {item.kind === "recipe" ? "Рецепт" : "Склад"} · Доступно {store.available(item)} {item.unit}
                        </small>
                      </span>
                      <span style={{ display: "grid", placeItems: "center", width: 32, height: 32, borderRadius: 10,
                        color: "#2159d5", background: "#edf4ff" }}><PanelIcon name="plus" /></span>
                    </PanelButton>
                  ))}
                </div>
                {store.lines.map(line => (
                  <div key={line.kind + line.id} style={{ display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap", marginTop: 10 }}>
                    <span style={{ flex: "1 1 100px", minWidth: 0 }}>{line.name}</span>
                    <select aria-label={`Место для позиции ${line.name}`} value={line.seatId}
                      onChange={event => store.setLineSeat(line, event.target.value)}
                      style={{ padding: "7px 8px", minHeight: 36, borderRadius: 9, fontSize: 13, fontWeight: 600,
                        border: "1px solid #d5dfed", color: line.seatId ? "#2459db" : "#526583",
                        background: line.seatId ? "#edf4ff" : "#fff", cursor: "pointer" }}>
                      <option value="">Без места</option>
                      {store.seats.map(seat => <option key={seat.id} value={seat.id}>Место {seat.number}</option>)}
                    </select>
                    <div style={{ display: "flex", alignItems: "center", gap: 6, marginLeft: "auto" }}>
                    <PanelButton aria-label={`Уменьшить ${line.name}`} onClick={() => store.change(line, -1)}>−</PanelButton>
                    <input aria-label={`Количество — ${line.name}`} type="number" min={1} step={1} value={line.quantity}
                      onFocus={event => event.target.select()}
                      onChange={event => store.setQuantity(line, event.target.valueAsNumber)}
                      style={{ width: 64, padding: 6, border: "1px solid #ccd6e3", borderRadius: 6 }} />
                    {line.unit}
                    <PanelButton aria-label={`Добавить ${line.name}`} disabled={store.available(line) <= 0}
                      onClick={() => store.change(line, 1)}>+</PanelButton>
                    </div>
                  </div>
                ))}
              </>
            )}
            <details open={store.editing !== null} style={{ marginTop: 14, border: "1px solid #e4eaf3", borderRadius: 12, padding: 12 }}>
              <summary style={{ cursor: "pointer", color: "#254ea9", fontWeight: 600 }}>
                <span style={{ display: "inline-flex", alignItems: "center", flexWrap: "wrap", gap: 8, verticalAlign: "middle" }}>
                  <PanelIcon name="guests" />
                  {store.editing ? `Гости заказа №${store.editing}` : "Гости"}
                  <span style={{ fontSize: 13, fontWeight: 400, color: "#536984" }}>
                    {store.clientIds.length ? `Выбрано — ${store.clientIds.length}` : "Выбрать клиентов"}
                  </span>
                </span>
              </summary>
              <input type="search" aria-label="Поиск гостей" placeholder="Имя или телефон" value={store.guestQuery}
                onChange={event => store.setGuestQuery(event.target.value)} style={{ width: "100%", padding: 10, marginTop: 10, fontSize: 16, border: "1px solid #d6dfec", borderRadius: 10 }} />
              <div style={{ maxHeight: 140, overflowY: "auto" }}>
                {store.visibleClients.map(client => (
                  <label key={client.id} style={{ display: "block", padding: "9px 0", cursor: "pointer" }}>
                    <input type="checkbox" style={{ accentColor: "#265cdc", marginRight: 8 }} checked={store.clientIds.includes(client.id)} onChange={() => store.toggleGuest(client.id)} />
                    {client.label}
                  </label>
                ))}
                {!store.visibleClients.length && <p>Клиенты не найдены</p>}
              </div>
            </details>
            {!store.editing && (
              <>
                <h3 style={{ margin: "18px 0 10px", fontWeight: 700, fontSize: 17 }}>Заказы стола
                  <span style={{ marginLeft: 8, fontSize: 13, color: "#4e6484", background: "#eff3f9", padding: "2px 8px", borderRadius: 20 }}>
                    {visit.orders.length}
                  </span>
                </h3>
                {visit.orders.map(order => (
                  <article key={order.id} style={{ padding: 14, border: "1px solid #e4eaf3", borderRadius: 12, marginBottom: 8, lineHeight: 1.75 }}>
                    <strong>Заказ №{order.id}</strong>
                    {order.bills.length ? store.receipts(order).map((bill, index) => (
                      <div key={index} style={{ padding: 8, background: "#f1f5f9", borderRadius: 8, marginTop: 6 }}>
                        <strong>Чек {index + 1} · {bill.seat ? `Место ${bill.seat}` : "Без места"}</strong>
                        {bill.lines.map(line => <div key={line.kind + line.id}>{line.name} × {line.quantity} {line.unit}</div>)}
                      </div>
                    )) : order.lines.map(line => <div key={line.kind + line.id}>{line.name} × {line.quantity} {line.unit}</div>)}
                    <p style={{ margin: "6px 0" }}>{store.guestNames(order)}</p>
                    <PanelButton disabled={store.cart.size > 0} onClick={() => store.split(order)} style={{ margin: "4px 8px 4px 0" }}>
                      {order.bills.length ? "Изменить чеки" : "Разделить на чеки"}
                    </PanelButton>
                    <PanelButton disabled={store.cart.size > 0} onClick={() => store.edit(order)}>Изменить гостей</PanelButton>
                  </article>
                ))}
                <PanelButton disabled={store.cart.size > 0} onClick={() => store.setClosing(true)}
                  style={{ color: "#a53223", background: "#fff7f5", borderColor: "#f6dad5" }}>
                  Освободить стол
                </PanelButton>
              </>
            )}
          </>
        )}
          </div>
          {!store.splitting && !store.closing && (
            <footer style={{ display: "flex", gap: 8, padding: "12px clamp(12px, 3vw, 22px)",
              borderTop: "1px solid #e4eaf3", flexShrink: 0, background: "#fff" }}>
              {store.editing && <PanelButton onClick={() => store.edit()}>Отмена</PanelButton>}
              <PanelButton disabled={!store.editing && !store.lines.length} onClick={store.submit}
                style={{ flex: 1, minHeight: 46, fontSize: 14, border: 0, borderRadius: 12, opacity: 1,
                  background: store.editing || store.lines.length ? "#2459db" : "#e7edf6",
                  color: store.editing || store.lines.length ? "white" : "#536884" }}>
                {store.editing ? "Сохранить гостей" : "Оформить и списать со склада"}
              </PanelButton>
            </footer>
          )}
        </div>
      </fieldset>
    </dialog>
  );
});
