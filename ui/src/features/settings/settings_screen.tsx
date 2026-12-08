import { observer } from "mobx-react-lite";
import { useLayoutEffect, useRef } from "react";
import type { PointerEvent } from "react";
import { useStore } from "../../core/helper/use_store";
import { drawFloorPlan } from "./floor_plan_canvas";
import { planHeight, planWidth } from "./settings_model";
import { SettingsStore } from "./settings_store";
import type { PlanTool } from "./settings_store";

export const SettingsScreenPath = "/settings";

const tools = {
  select: { label: "Выбрать", hint: "Потяните с пустого места, чтобы выделить объекты рамкой. Чтобы переместить выделение, потяните за объект или за пустое место внутри синей рамки." },
  wall: { label: "Стена", hint: "Проведите от начала стены к её концу. Соедините стены, чтобы обозначить помещение." },
  tableOutline: { label: "Контур стола", hint: "Отметьте углы стола на схеме, затем нажмите «Завершить контур» или Enter. Esc отменяет рисование." },
  seat: { label: "Место", hint: "Нажмите рядом со столом, чтобы поставить посадочное место." },
} satisfies Record<PlanTool, { label: string; hint: string }>;

function canvasPoint(event: PointerEvent<HTMLCanvasElement>) {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * planWidth / rect.width,
    y: (event.clientY - rect.top) * planHeight / rect.height,
  };
}

export const SettingsScreen = observer(() => {
  const store = useStore(SettingsStore);
  const canvas = useRef<HTMLCanvasElement>(null);
  const { visibleElements, highlightedIds, frame, selectionFrame, selectedIds, tableOutline } = store;

  useLayoutEffect(() => {
    const node = canvas.current;
    const context = node?.getContext("2d");
    if (node && context) {
      context.setTransform(node.width / planWidth, 0, 0, node.height / planHeight, 0, 0);
      drawFloorPlan(context, visibleElements, highlightedIds, frame, selectionFrame, tableOutline);
    }
  }, [visibleElements, highlightedIds, frame, selectionFrame, tableOutline]);

  return (
    <main style={{ maxWidth: 1140, margin: "0 auto", padding: "clamp(16px, 4vw, 40px)", color: "#17243a", fontFamily: "Manrope, system-ui, sans-serif" }}>
      <header style={{ display: "flex", flexWrap: "wrap", alignItems: "baseline", justifyContent: "space-between", gap: "8px 20px", margin: "16px 0" }}>
        <h1 style={{ margin: 0, color: "inherit", fontSize: "clamp(25px, 4vw, 36px)", fontWeight: 700 }}>План зала</h1>
        <div style={{ color: "#475b77", fontSize: 14 }}>Столы: {store.tableCount} · Места: {store.seatCount}</div>
      </header>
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
        <div style={{ borderBlock: "1px solid #dce5f0" }}>
          <canvas
            ref={canvas}
            width={planWidth * 2}
            height={planHeight * 2}
            tabIndex={0}
            aria-label="Схема зала"
            aria-describedby="floor-plan-help"
            style={{ display: "block", width: "100%", height: "auto", touchAction: "none", cursor: store.tool === "select" ? "grab" : "crosshair" }}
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
        <div role="status" style={{ minHeight: 40, padding: "10px 14px", color: "#475b77", fontSize: 14 }}>{store.message}</div>
      </section>
    </main>
  );
});
