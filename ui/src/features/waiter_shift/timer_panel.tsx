import { observer } from "mobx-react-lite";
import type { WaiterShiftStore } from "./waiter_shift_store";

export const TimerPanel = observer(({ store }: { store: WaiterShiftStore }) => {
  const visit = store.visit;
  if (!visit) return null;
  const due = store.due.includes(visit);
  return (
    <section style={{ display: "grid", gap: 10, padding: 12, marginTop: 12, borderRadius: 10,
      background: due ? "#fee2e2" : "#eef6ff", overflowWrap: "anywhere" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 8 }}>
        <strong style={{ fontVariantNumeric: "tabular-nums" }}>{store.timerLabel(visit) || "Таймер выключен"}</strong>
        {visit.remindAt && <button style={{ marginLeft: "auto" }} onClick={() => store.timer(0)}>
          {due ? "Подошёл" : "Отменить таймер"}
        </button>}
      </div>
      {visit.remindAt && <span>{store.timerDescription(visit)}</span>}
      <details>
        <summary style={{ cursor: "pointer", color: "#1749a3", fontWeight: 600 }}>Настроить таймер и шаблоны</summary>
        <div style={{ display: "grid", gap: 10, marginTop: 12 }}>
          <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 88px", gap: 8 }}>
            <label style={{ display: "grid", gap: 4 }}>Задача
              <input type="search" placeholder="Название или поиск шаблона" maxLength={80} value={store.timerName}
                onChange={e => store.setTimerName(e.target.value)}
                style={{ padding: 8, borderRadius: 6, border: "1px solid #bdcde0", minWidth: 0 }} />
            </label>
            <label style={{ display: "grid", gap: 4 }}>Минуты
              <input type="number" min={1} max={120} value={store.timerMinutes} onChange={e => store.setTimerMinutes(e.target.value)}
                style={{ padding: 8, borderRadius: 6, border: "1px solid #bdcde0", minWidth: 0 }} />
            </label>
          </div>
          {!store.validMinutes && <small role="alert">Введите от 1 до 120 целых минут.</small>}
          <div style={{ maxHeight: 155, overflowY: "auto", display: "grid", gap: 5 }}>
            {store.matchingTemplates.map(t => (
              <div key={t.id} style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                <button onClick={() => store.selectTemplate(t)} style={{ flex: 1, textAlign: "left", cursor: "pointer",
                  background: "white", border: 0, borderRadius: 6, padding: 8, color: "#1749a3", overflowWrap: "anywhere" }}>
                  {t.name} · {t.minutes} мин
                </button>
                {store.pendingDelete === t.id ? <>
                  <button onClick={store.deleteTemplate}>Удалить шаблон?</button>
                  <button onClick={() => store.confirmDelete(null)}>Отмена</button>
                </> : <button aria-label={`Удалить шаблон ${t.name}`} onClick={() => store.confirmDelete(t.id)}
                  style={{ color: "#a13424", cursor: "pointer", background: "transparent", border: 0 }}>Удалить</button>}
              </div>
            ))}
            {!store.matchingTemplates.length && <small>Нет подходящих шаблонов</small>}
          </div>
          <button disabled={!store.canCreateTemplate} onClick={store.createTemplate} style={{ padding: 6 }}>
            + Сохранить задачу и время как шаблон
          </button>
          <label style={{ display: "grid", gap: 4 }}>Комментарий для этого стола
            <textarea maxLength={300} rows={2} value={store.timerComment} onChange={e => store.setTimerComment(e.target.value)}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #bdcde0", resize: "vertical", font: "inherit" }} />
          </label>
          <button disabled={!store.validMinutes} onClick={store.startTimer}
            style={{ background: "#2563eb", borderRadius: 8, border: 0, padding: 10, color: "white", cursor: "pointer" }}>
            {visit.remindAt ? "Перезапустить таймер" : "Запустить таймер"}
          </button>
        </div>
      </details>
    </section>
  );
});
