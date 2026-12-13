import { PanelButton } from "./panel_controls";
import { observer } from "mobx-react-lite";
import type { WaiterShiftStore } from "./waiter_shift_store";

export const BillEditor = observer(({ store }: { store: WaiterShiftStore }) => {
  const order = store.splitting;
  if (!order) return null;
  return (
    <section>
      <h3 style={{ margin: "18px 0 8px", fontWeight: 700 }}>Чеки заказа №{order.id}</h3>
      <p>Добавьте чек и укажите, сколько перенести в него из первого. Остаток в первом чеке пересчитается автоматически.</p>
      {!store.seats.length && <p>На плане этажа нет мест. Чеки можно сохранить без привязки.</p>}
      {store.bills.map((bill, index) => (
        <div key={index} style={{ padding: 12, background: "#f1f5f9", marginBottom: 10, borderRadius: 10 }}>
          <div style={{ display: "flex", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
            <strong>Чек {index + 1}</strong>
            <select aria-label={`Место для чека ${index + 1}`} value={bill.seatId}
              onChange={event => store.setSeat(index, event.target.value)} style={{ padding: 8, border: "1px solid #d5dfed", borderRadius: 8, background: "white" }}>
              <option value="">Без места</option>
              {store.seats.map(s => <option key={s.id} value={s.id}>Место {s.number}</option>)}
            </select>
            {index > 0 && <PanelButton onClick={() => store.removeBill(index)}>Вернуть в первый чек</PanelButton>}
          </div>
          {order.lines.map((line, i) => (
            <label key={i} style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 8 }}>
              <span style={{ flex: 1 }}>{line.name} · {line.unit}</span>
              {index === 0 ? <strong>{bill.quantities[i]}</strong> :
                <input type="number" min={0} max={bill.quantities[i] + store.bills[0].quantities[i]}
                  value={bill.quantities[i]} onFocus={event => event.target.select()}
                  onChange={event => store.allocate(index, i, event.target.valueAsNumber || 0)}
                  style={{ padding: 8, width: 80, border: "1px solid #d5dfed", borderRadius: 8 }} />}
            </label>
          ))}
        </div>
      ))}
      {!store.validBills && <p role="status">В каждом чеке должна остаться хотя бы одна позиция. Проверьте выбранные места.</p>}
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <PanelButton disabled={store.bills.length >= 100} onClick={store.addBill}>+ Добавить чек</PanelButton>
        <PanelButton disabled={!store.validBills} onClick={store.saveBills}
          style={{ background: "#2563eb", color: "white", border: 0, borderRadius: 8, padding: 10, opacity: store.validBills ? 1 : 0.5 }}>
          Сохранить чеки
        </PanelButton>
        <PanelButton onClick={store.cancelSplit}>Отмена</PanelButton>
      </div>
    </section>
  );
});
