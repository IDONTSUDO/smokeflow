import { observer } from "mobx-react-lite";
import { useEffect, useLayoutEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { useStore } from "../../core/helper/use_store";
import { drawFloorPlan } from "./floor_plan_canvas";
import { maxFloors, planWidth } from "./settings_model";
import { SettingsStore } from "./settings_store";
import type { PlanTool } from "./settings_store";

const tools = {
  select: { label: "Выбрать", hint: "Потяните с пустого места, чтобы выделить объекты рамкой. Чтобы переместить выделение, потяните за объект или за пустое место внутри синей рамки." },
  pan: { label: "Рука", hint: "Зажмите левую кнопку мыши или коснитесь экрана и потяните, чтобы переместить план." },
  wall: { label: "Стена", hint: "Проведите от начала стены к её концу. Соедините стены, чтобы обозначить помещение." },
  tableOutline: { label: "Контур стола", hint: "Отметьте углы стола на схеме, затем нажмите «Завершить контур» или Enter. Esc отменяет рисование." },
  seat: { label: "Место", hint: "Нажмите рядом со столом, чтобы поставить посадочное место." },
} satisfies Record<PlanTool, { label: string; hint: string }>;

function pointFromViewport(rect: DOMRect, zoom: number, pointer: { clientX: number; clientY: number }) {
  const scale = rect.width / planWidth * zoom / 100;
  return {
    x: (pointer.clientX - rect.left - rect.width / 2) / scale,
    y: (pointer.clientY - rect.top - rect.height / 2) / scale,
  };
}

export const FloorPlanEditor = observer(() => {
  const store = useStore(SettingsStore);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { visibleElements, highlightedIds, frame, selectionFrame, selectedIds, tableOutline, zoom, viewCenter } = store;

  useLayoutEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (!node || !context) return;

    const draw = () => {
      const { width, height } = node.getBoundingClientRect();
      if (!width || !height) return;
      const pixelRatio = window.devicePixelRatio || 1;
      const pixelWidth = Math.round(width * pixelRatio);
      const pixelHeight = Math.round(height * pixelRatio);
      if (node.width !== pixelWidth) node.width = pixelWidth;
      if (node.height !== pixelHeight) node.height = pixelHeight;

      const scale = width / planWidth * zoom / 100;
      const halfWidth = width / (2 * scale);
      const halfHeight = height / (2 * scale);
      const bounds = {
        left: viewCenter.x - halfWidth, right: viewCenter.x + halfWidth,
        top: viewCenter.y - halfHeight, bottom: viewCenter.y + halfHeight,
      };
      const scaleX = scale * node.width / width;
      const scaleY = scale * node.height / height;
      context.setTransform(scaleX, 0, 0, scaleY, -bounds.left * scaleX, -bounds.top * scaleY);
      drawFloorPlan(context, bounds, visibleElements, highlightedIds, frame, selectionFrame, tableOutline);
    };

    draw();
    const observer = new ResizeObserver(draw);
    observer.observe(node);
    return () => observer.disconnect();
  }, [visibleElements, highlightedIds, frame, selectionFrame, tableOutline, zoom, viewCenter]);

  useEffect(() => {
    const node = canvas.current;
    if (!node) return;
    const onWheel = (event: WheelEvent) => {
      if ((!event.ctrlKey && !event.metaKey) || event.deltaY === 0) return;
      event.preventDefault();
      const offset = pointFromViewport(node.getBoundingClientRect(), store.zoom, event);
      store.changeZoom(event.deltaY < 0 ? "in" : "out", {
        x: store.viewCenter.x + offset.x, y: store.viewCenter.y + offset.y,
      });
    };
    node.addEventListener("wheel", onWheel, { passive: false });
    return () => node.removeEventListener("wheel", onWheel);
  }, [store]);

  function canvasPoint(event: PointerEvent<HTMLCanvasElement>) {
    const offset = pointFromViewport(event.currentTarget.getBoundingClientRect(), store.zoom, event);
    if (store.tool === "pan") return offset;
    return { x: store.viewCenter.x + offset.x, y: store.viewCenter.y + offset.y };
  }

  return (
    <div>
      {!store.ready && (
        <div style={{ marginBottom: 12 }}>
          <p role="status">{store.message || "Загружаем настройки…"}</p>
          {!store.loading && store.message && (
            <button type="button" onClick={store.init}>Загрузить снова</button>
          )}
        </div>
      )}
      <div hidden={!store.ready}>
        {store.canImportBrowserPlan && (
          <div style={{ padding: 12, marginBottom: 12, border: "1px solid #dce5f0", borderRadius: 8 }}>
            <p style={{ margin: "0 0 8px" }}>В этом браузере есть сохранённый план. Его можно перенести в базу данных.</p>
            <button type="button" onClick={store.importBrowserPlan}>Перенести план</button>
          </div>
        )}
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: 12, marginBottom: 10 }}>
          <form
            noValidate
            onSubmit={(event) => {
              event.preventDefault();
              store.applyFloorCount();
            }}
            style={{ display: "flex", flexWrap: "wrap", alignItems: "end", gap: 8 }}
          >
            <label style={{ display: "grid", gap: 4, fontSize: 14 }}>
              Количество этажей
              <input
                type="number"
                min={1}
                max={maxFloors}
                step={1}
                value={store.floorCountInput}
                aria-invalid={Boolean(store.floorCountError)}
                aria-describedby={store.floorCountError ? "floor-count-error" : undefined}
                onChange={(event) => store.setFloorCountInput(event.currentTarget.value)}
                style={{ width: "100%", minHeight: 40, border: "1px solid #dce5f0", borderRadius: 7 }}
              />
            </label>
            <button type="submit" style={{
              minHeight: 40, padding: "6px 12px", border: "1px solid #dce5f0", borderRadius: 7,
              background: "#fff", color: "#24334a", font: "inherit", cursor: "pointer",
            }}>
              Применить
            </button>
          </form>
          <label style={{ display: "grid", gap: 4, fontSize: 14 }}>
            Текущий этаж
            <select
              value={store.activeFloor}
              onChange={(event) => store.selectFloor(Number(event.currentTarget.value))}
              style={{ minHeight: 40, padding: "6px 10px", border: "1px solid #dce5f0", borderRadius: 7, background: "#fff", color: "#24334a" }}
            >
              {Array.from({ length: store.floorCount }, (_, index) => (
                <option key={index + 1} value={index + 1}>Этаж {index + 1}</option>
              ))}
            </select>
          </label>
          <div role="group" aria-label="Масштаб плана" style={{ display: "flex", gap: 4 }}>
            {([
              { action: "out", label: "Уменьшить масштаб", text: "−", enabled: store.canZoomOut },
              { action: "reset", label: `Масштаб ${zoom}%. Сбросить до 100%`, text: `${zoom}%`, enabled: zoom !== 100 },
              { action: "in", label: "Увеличить масштаб", text: "+", enabled: store.canZoomIn },
            ] as const).map(({ action, label, text, enabled }) => (
              <button
                type="button"
                key={action}
                aria-label={label}
                title={label}
                disabled={!enabled}
                onClick={() => store.changeZoom(action)}
                style={{
                  minWidth: action === "reset" ? 65 : 38, minHeight: 40, padding: "4px 8px",
                  border: "1px solid #dce5f0", borderRadius: 7, background: "#fff",
                  color: enabled ? "#24334a" : "#66758a", font: "inherit", cursor: enabled ? "pointer" : "default",
                }}
              >
                {text}
              </button>
            ))}
          </div>
          <button type="button" onClick={store.centerView} style={{
            minHeight: 40, padding: "6px 12px", border: "1px solid #dce5f0", borderRadius: 7,
            background: "#fff", color: "#24334a", font: "inherit", cursor: "pointer",
          }}>
            К началу плана
          </button>
          <div style={{ marginInlineStart: "auto", paddingBottom: 8, color: "#475b77", fontSize: 14 }}>
            Столы: {store.tableCount} · Места: {store.seatCount}
          </div>
        </div>
        {store.floorCountError && (
          <p id="floor-count-error" role="alert" style={{ margin: "0 0 10px", color: "#a52b36", fontSize: 14 }}>
            {store.floorCountError}
          </p>
        )}
        <section
          aria-label="Редактор плана зала"
          style={{ overflow: "hidden", border: "1px solid #dce5f0", borderRadius: 12, background: "#fff" }}
          onKeyDown={(event) => {
            if ((event.ctrlKey || event.metaKey) && !event.altKey) {
              if (event.code === "KeyZ" || event.code === "KeyY") {
                event.preventDefault();
                if (event.code === "KeyY" || event.shiftKey) store.redo();
                else store.undo();
              }
            } else if (event.target === canvas.current && store.handleKey(event.key)) {
              event.preventDefault();
            }
          }}
        >
          <div role="group" aria-label="Инструменты" style={{ display: "flex", flexWrap: "wrap", gap: 8, padding: "14px 14px 0" }}>
            {(Object.keys(tools) as PlanTool[]).map((tool) => (
              <button
                type="button"
                key={tool}
                aria-pressed={store.tool === tool}
                onClick={() => store.setTool(tool)}
                style={{
                  minHeight: 40, padding: "6px 12px", borderRadius: 7, font: "inherit", cursor: "pointer",
                  border: `1px solid ${store.tool === tool ? "#2563eb" : "#dce5f0"}`,
                  background: store.tool === tool ? "#eaf2ff" : "#fff",
                  color: store.tool === tool ? "#1d4ed8" : "#24334a",
                }}
              >
                {tools[tool].label}
              </button>
            ))}
            {store.tool === "tableOutline" && (
              <button
                type="button"
                disabled={!store.canFinishTableOutline}
                onClick={store.finishTableOutline}
                style={{
                  minHeight: 40, padding: "6px 12px", border: "1px solid #dce5f0", borderRadius: 7,
                  background: store.canFinishTableOutline ? "#2563eb" : "#f1f5f9",
                  color: store.canFinishTableOutline ? "#fff" : "#66758a", font: "inherit",
                  cursor: store.canFinishTableOutline ? "pointer" : "default",
                }}
              >
                Завершить контур
              </button>
            )}
            {[
              { label: "Отменить", enabled: store.canUndo, action: store.undo, shortcut: "Control+Z Meta+Z" },
              { label: "Повторить", enabled: store.canRedo, action: store.redo, shortcut: "Control+Shift+Z Meta+Shift+Z Control+Y Meta+Y" },
            ].map(({ label, enabled, action, shortcut }) => (
              <button
                type="button"
                key={label}
                disabled={!enabled}
                aria-keyshortcuts={shortcut}
                onClick={action}
                style={{
                  minHeight: 40, padding: "6px 12px", border: "1px solid #dce5f0", borderRadius: 7,
                  background: "#fff", color: enabled ? "#24334a" : "#66758a", font: "inherit",
                  cursor: enabled ? "pointer" : "default",
                }}
              >
                {label}
              </button>
            ))}
            <button
              type="button"
              disabled={selectedIds.size === 0}
              onClick={store.deleteSelection}
              style={{
                minHeight: 40, marginInlineStart: "auto", padding: "6px 12px", border: "1px solid #dce5f0",
                borderRadius: 7, background: "#fff", font: "inherit",
                color: selectedIds.size > 0 ? "#a52b36" : "#66758a", cursor: selectedIds.size > 0 ? "pointer" : "default",
              }}
            >
              Удалить выбранное
            </button>
          </div>
          <p id="floor-plan-help" style={{ margin: 0, padding: "10px 14px", color: "#475b77", fontSize: 14 }}>
            {tools[store.tool].hint}
          </p>
          <div style={{
            position: "relative", aspectRatio: "5 / 3", minHeight: 280, maxHeight: "74dvh",
            borderBlock: "1px solid #dce5f0", overflow: "hidden", background: "#fbfcfe",
          }}>
            <canvas
              ref={canvas}
              tabIndex={0}
              aria-label="Схема зала"
              aria-describedby="floor-plan-help"
              style={{
                position: "absolute", inset: 0, display: "block", width: "100%", height: "100%", touchAction: "none",
                cursor: store.tool === "pan" ? (store.isPanning ? "grabbing" : "grab") : store.tool === "select" ? "default" : "crosshair",
              }}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.currentTarget.focus({ preventScroll: true });
                if (store.beginPointer(event.pointerId, canvasPoint(event))) event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => store.movePointer(event.pointerId, canvasPoint(event))}
              onPointerUp={(event) => store.finishPointer(event.pointerId, canvasPoint(event))}
              onPointerCancel={(event) => store.cancelPointer(event.pointerId)}
              onLostPointerCapture={(event) => store.cancelPointer(event.pointerId)}
            >
              Для редактирования схемы нужен браузер с поддержкой Canvas.
            </canvas>
          </div>
          <div style={{ minHeight: 40, padding: "10px 14px", color: "#475b77", fontSize: 14 }}>
            <span role="status">{store.message}</span>
            {store.saveError && !store.saveError.conflict && (
              <button type="button" onClick={store.retrySave} style={{ marginInlineStart: 8 }}>Повторить сохранение</button>
            )}
          </div>
        </section>
      </div>
    </div>
  );
});
