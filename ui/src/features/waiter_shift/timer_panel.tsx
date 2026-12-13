import { PanelButton, PanelIcon } from "./panel_controls";
import { observer } from "mobx-react-lite";
import type { WaiterShiftStore } from "./waiter_shift_store";

export const TimerPanel = observer(({ store }: { store: WaiterShiftStore }) => {
  const visit = store.visit;
  if (!visit) return null;
  const due = store.due.includes(visit);
  return (
    <section style={{ padding: "12px 14px", borderRadius: 14, fontSize: 13,
      border: due ? "1px solid #fecaca" : "1px solid #dce7ff",
      background: due ? "#fff1f2" : "linear-gradient(110deg,#edf4ff,#f6f8ff)", overflowWrap: "anywhere" }}>
      <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10 }}>
        <span style={{ display: "grid", placeItems: "center", width: 36, height: 36, borderRadius: 12,
          background: due ? "#be123c" : "#285ad6", color: "white" }}><PanelIcon name="clock" /></span>
        <div style={{ flex: "1 1 110px", minWidth: 0 }}>
          <strong style={{ fontVariantNumeric: "tabular-nums", fontSize: visit.remindAt && !due ? 21 : 15,
            lineHeight: 1.2, color: due ? "#a61239" : "#193977" }}>{due && "Просрочено "}{store.timerLabel(visit) || "Таймер выключен"}</strong>
          {visit.remindAt && <div style={{ color: "#425878", marginTop: 2 }}>{store.timerDescription(visit)}</div>}
        </div>
        {visit.remindAt && <PanelButton style={{ marginLeft: "auto", color: due ? "#a61239" : "#274886" }} onClick={() => store.timer(0)}>
          {due ? "Подошёл" : "Отменить таймер"}
        </PanelButton>}
      </div>
      <details style={{ marginTop: 10, paddingTop: 9, borderTop: "1px solid #253e771a" }}>
        <summary style={{ cursor: "pointer", color: "#2452b9", fontWeight: 600 }}>Настроить таймер и шаблоны</summary>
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
                <PanelButton onClick={() => store.selectTemplate(t)} style={{ flex: 1, textAlign: "left", cursor: "pointer",
                  background: "white", border: 0, borderRadius: 6, padding: 8, color: "#1749a3", overflowWrap: "anywhere" }}>
                  {t.name} · {t.minutes} мин
                </PanelButton>
                {store.pendingDelete === t.id ? <>
                  <PanelButton onClick={store.deleteTemplate}>Удалить шаблон?</PanelButton>
                  <PanelButton onClick={() => store.confirmDelete(null)}>Отмена</PanelButton>
                </> : <PanelButton aria-label={`Удалить шаблон ${t.name}`} onClick={() => store.confirmDelete(t.id)}
                  style={{ color: "#a13424", cursor: "pointer", background: "transparent", border: 0 }}>Удалить</PanelButton>}
              </div>
            ))}
            {!store.matchingTemplates.length && <small>Нет подходящих шаблонов</small>}
          </div>
          <PanelButton disabled={!store.canCreateTemplate} onClick={store.createTemplate} style={{ padding: 6 }}>
            + Сохранить задачу и время как шаблон
          </PanelButton>
          <label style={{ display: "grid", gap: 4 }}>Комментарий для этого стола
            <textarea maxLength={300} rows={2} value={store.timerComment} onChange={e => store.setTimerComment(e.target.value)}
              style={{ padding: 8, borderRadius: 6, border: "1px solid #bdcde0", resize: "vertical", font: "inherit" }} />
          </label>
          <PanelButton disabled={!store.validMinutes} onClick={store.startTimer}
            style={{ background: "#2563eb", borderRadius: 8, border: 0, padding: 10, color: "white", cursor: "pointer" }}>
            {visit.remindAt ? "Перезапустить таймер" : "Запустить таймер"}
          </PanelButton>
        </div>
      </details>
    </section>
  );
});
