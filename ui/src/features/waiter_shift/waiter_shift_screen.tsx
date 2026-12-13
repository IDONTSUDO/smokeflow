import { observer } from "mobx-react-lite";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { drawFloorPlan } from "../settings/floor_plan_canvas";
import { PlanViewStore } from "./plan_view_store";
import { TablePanel } from "./table_panel";
import { WaiterShiftStore } from "./waiter_shift_store";

export const WaiterShiftScreenPath = "/waiter-shift";

const point = (rect: DOMRect, event: { clientX: number; clientY: number }) => ({
  x: event.clientX - rect.left,
  y: event.clientY - rect.top,
});

export const WaiterShiftScreen = observer(() => {
  const [store] = useState(() => new WaiterShiftStore());
  const [view] = useState(() => new PlanViewStore());
  const { zoom, x, y, width: planWidth, height: planHeight } = view;
  const canvas = useRef<HTMLCanvasElement>(null);
  const { bounds, elements, occupied, seats, timerMarks } = store;

  useEffect(() => {
    void store.load();
    const timer = window.setInterval(store.tick, 1000);
    const sync = window.setInterval(store.refreshVisits, 15000);
    return () => {
      window.clearInterval(timer);
      window.clearInterval(sync);
    };
  }, [store]);

  useLayoutEffect(view.reset, [view, store.floor]);

  useLayoutEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const resize = new ResizeObserver(([entry]) => {
      view.resize(Math.round(entry.contentRect.width), Math.round(entry.contentRect.height));
    });
    resize.observe(node);
    const wheel = (event: WheelEvent) => {
      if (!event.deltaY || (view.zoom === view.minZoom && event.deltaY > 0 && !event.ctrlKey)) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 600 : 1);
      view.scale(Math.exp(-delta * 0.002), point(node.getBoundingClientRect(), event));
    };
    node.addEventListener("wheel", wheel, { passive: false });
    return () => {
      resize.disconnect();
      node.removeEventListener("wheel", wheel);
    };
  }, [view, Boolean(bounds)]);

  useLayoutEffect(() => {
    const context = canvas.current?.getContext("2d");
    if (!context || !bounds) return;
    const scale = zoom * Math.min(
      2,
      Math.max(1, planWidth - 32) / (bounds.right - bounds.left),
      Math.max(1, planHeight - 32) / (bounds.bottom - bounds.top),
    );
    const width = planWidth / scale;
    const height = planHeight / scale;
    const left = (bounds.left + bounds.right - width * zoom) / 2 - x / scale;
    const top = (bounds.top + bounds.bottom - height * zoom) / 2 - y / scale;
    context.setTransform(
      2 * scale,
      0,
      0,
      2 * scale,
      -left * 2 * scale,
      -top * 2 * scale,
    );
    drawFloorPlan(
      context,
      { left, top, right: left + width, bottom: top + height },
      elements,
      new Set(),
      null,
      null,
      [],
      occupied,
    );
    context.textAlign = "center";
    context.textBaseline = "middle";
    for (const { center: { x, y }, due, text, name, width, nameY } of timerMarks) {
      context.font = "600 11px system-ui";
      let label = name;
      if (context.measureText(label).width > width) {
        const letters = Array.from(name);
        while (letters.length && context.measureText(letters.join("") + "…").width > width) letters.pop();
        label = letters.join("") + "…";
      }
      context.fillStyle = due ? "#991b1b" : "#17243a";
      context.fillText(label, x, nameY);
      context.font = "bold 12px system-ui";
      context.beginPath();
      context.roundRect(x - 31, y + 7, 62, 16, 6);
      context.fillStyle = due ? "#b91c1c" : "#1e3a5f";
      context.fill();
      context.fillStyle = "#fff";
      context.fillText(text, x, y + 15, 56);
    }
    context.fillStyle = "#17243a";
    context.font = "bold 11px system-ui";
    for (const seat of seats) context.fillText(String(seat.number), seat.center.x, seat.center.y, 20);
  }, [bounds, elements, occupied, seats, timerMarks, zoom, x, y, planWidth, planHeight]);

  return (
    <main style={{ height: "100dvh", boxSizing: "border-box", display: "flex", flexDirection: "column",
      gap: 8, padding: 6, overflow: "hidden", color: "#17243a" }}>
      <div style={{ display: "flex", alignItems: "center", gap: 6, flexShrink: 0 }}>
        <div role="group" aria-label="Выбор этажа" style={{ display: "flex", flex: 1, minWidth: 0, gap: 6, overflowX: "auto" }}>
          {store.floors.map((floor) => {
            const active = store.floor === floor;
            return (
              <button
                key={floor}
                type="button"
                aria-pressed={active}
                onClick={() => store.selectFloor(floor)}
                style={{
                  flexShrink: 0,
                  padding: "8px 10px",
                  borderRadius: 8,
                  cursor: "pointer",
                  fontWeight: 600,
                  border: `1px solid ${active ? "#2563eb" : "#dce5f0"}`,
                  background: active ? "#2563eb" : "#fff",
                  color: active ? "#fff" : "#24334a",
                }}
              >
                Этаж {floor}
              </button>
            );
          })}
        </div>
        {bounds && <>
            <button aria-label="Уменьшить план" disabled={zoom <= view.minZoom} onClick={() => view.scale(0.8)}
              style={{ width: 40, height: 40, borderRadius: 8, border: "1px solid #dce5f0", background: "white", fontSize: 20 }}>−</button>
            <button aria-label="Увеличить план" disabled={zoom >= 6} onClick={() => view.scale(1.25)}
              style={{ width: 40, height: 40, borderRadius: 8, border: "1px solid #dce5f0", background: "white", fontSize: 20 }}>+</button>
        </>}
          <button type="button" disabled={store.loading} onClick={store.load}
            style={{ marginLeft: "auto", border: "1px solid #dce5f0", background: "white", color: "#24334a", borderRadius: 8, padding: "8px 6px" }}>
            Обновить
          </button>
        </div>
      <div style={{ maxHeight: "20dvh", flexShrink: 0, overflowY: "auto", overflowWrap: "anywhere",
        display: store.due.length || store.loading || (!store.visit && store.error) ? "block" : "none" }}>
      {store.due.map(v => (
        <div role="alert" key={v.id} style={{ padding: 12, background: "#fee2e2", color: "#991b1b", borderRadius: 8, marginBottom: 8 }}>
          Этаж {v.floor}, стол {v.number} — пора подойти к гостям · {store.timerDescription(v)} · {store.timerLabel(v)}
          <button disabled={store.loading} onClick={() => store.openReminder(v)} style={{ marginLeft: 10 }}>К столу</button>
        </div>
      ))}
      {store.loading && <p role="status">Обновляем смену…</p>}
      {!store.visit && store.error && <p role="alert" style={{ color: "#b42318" }}>{store.error}</p>}
      </div>
      {bounds ? (
        <>
          <canvas ref={canvas} width={planWidth * 2} height={planHeight * 2} aria-label={`План зала, этаж ${store.floor}`}
            onPointerDown={event => {
              if (event.button !== 0) return;
              event.currentTarget.setPointerCapture(event.pointerId);
              view.down(event.pointerId, point(event.currentTarget.getBoundingClientRect(), event));
            }}
            onPointerMove={event => {
              if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
              const rect = event.currentTarget.getBoundingClientRect();
              view.move(event.pointerId, point(rect, event), 6);
            }}
            onPointerCancel={event => view.up(event.pointerId)}
            onLostPointerCapture={event => view.up(event.pointerId)}
            onPointerUp={event => {
              const rect = event.currentTarget.getBoundingClientRect();
              const pos = point(rect, event);
              view.move(event.pointerId, pos, 6);
              if (!view.up(event.pointerId)) return;
              const context = event.currentTarget.getContext("2d");
              if (context) store.hit(new DOMPoint(pos.x * 2, pos.y * 2).matrixTransform(context.getTransform().inverse()));
            }}
            style={{ display: "block", width: "100%", height: 0, minHeight: 0, flex: "1 1 0", touchAction: "none", userSelect: "none",
              cursor: zoom > 1 ? "grab" : "pointer", borderRadius: 12, outline: "1px solid #dce5f0" }} />
          <div style={{ display: "flex", flexShrink: 0, overflowX: "auto", gap: 8 }}>
            {store.tables.map(table => (
              <button key={table.id} disabled={store.loading || !store.shift} onClick={() => store.open(table.id)}
                style={{ whiteSpace: "nowrap", flexShrink: 0, padding: 10, border: 0, borderRadius: 8, cursor: "pointer",
                  background: occupied.has(table.id) ? "#fed7aa" : "#dbeafe", color: "#17243a" }}>
                Стол {table.number} · {store.tableStatus(table.id)}
              </button>
            ))}
          </div>
        </>
      ) : !store.loading && !store.error && <p>{store.building ? "На этом этаже пока нет объектов." : "План зала ещё не сохранён в настройках."}</p>}
      {store.visit && <TablePanel store={store} />}
    </main>
  );
});
