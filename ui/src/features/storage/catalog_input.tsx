import { observer } from "mobx-react-lite";
import type { CatalogStore } from "./catalog_store";

export const CatalogInput = observer(
  ({ store, label, maxLength }: { store: CatalogStore; label: string; maxLength: number }) => (
    <div style={{ display: "grid", gap: 4, minWidth: 0 }}>
      <label htmlFor={store.field}>{label}</label>
      <div
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) store.close();
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape" && store.open) {
            event.stopPropagation();
            store.close();
          }
        }}
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1fr) 38px",
          minWidth: 0,
          border: "1px solid #2563eb",
          borderRadius: 6,
          background: "#f5f9ff",
          boxShadow: store.open ? "0 0 0 3px #dbeafe" : undefined,
        }}
      >
        <input
          id={store.field}
          required={store.field === "unitsOfMeasurement"}
          autoComplete="off"
          placeholder="Выберите или введите"
          maxLength={maxLength}
          value={store.value}
          onFocus={() => void store.search()}
          onClick={() => {
            if (!store.open) void store.search();
          }}
          onChange={(event) => store.change(event.target.value)}
          style={{ flex: 1, padding: 8, minWidth: 0, border: 0, background: "transparent", color: "#172554" }}
        />
        <button
          type="button"
          aria-label={label}
          aria-expanded={store.open}
          onMouseDown={(event) => {
            event.preventDefault();
            event.currentTarget.focus();
          }}
          onClick={store.toggle}
          style={{
            display: "grid",
            placeItems: "center",
            width: 38,
            padding: 0,
            cursor: "pointer",
            background: "#1d4ed8",
            color: "white",
            border: 0,
            borderRadius: "0 5px 5px 0",
          }}
        >
          <svg
            width="20"
            height="20"
            viewBox="0 0 20 20"
            aria-hidden="true"
            style={{ transform: store.open ? "rotate(180deg)" : undefined }}
          >
            <path
              d="M5 8l5 5 5-5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        {store.open && (
          <div
            onMouseDown={(event) => event.preventDefault()}
            style={{
              gridColumn: "1 / -1",
              borderTop: "1px solid #bfdbfe",
              display: "grid",
              maxHeight: 120,
              overflowY: "auto",
              padding: 4,
              background: "white",
              borderRadius: "0 0 5px 5px",
              gridAutoRows: "max-content",
            }}
          >
            {store.status === "searching" && !store.options.length && <small role="status">Поиск…</small>}
            {store.error && <small role="alert">{store.error}</small>}
            {store.status === "error" && (
              <button type="button" onClick={() => void store.search(store.query)}>
                Повторить поиск
              </button>
            )}
            {store.options.length > 0 && <small style={{ padding: 4, color: "#475569" }}>Из справочника</small>}
            {store.options.map((item) => (
              <button
                key={item}
                type="button"
                onClick={() => store.select(item)}
                style={{
                  padding: 8,
                  background: item === store.name ? "#dbeafe" : "#f1f5f9",
                  border: 0,
                  borderRadius: 4,
                  color: "#172554",
                  textAlign: "left",
                  cursor: "pointer",
                  overflowWrap: "anywhere",
                }}
              >
                {item}
              </button>
            ))}
            {store.canAdd && (
              <button
                type="button"
                onClick={store.add}
                style={{
                  padding: 8,
                  color: "#1d4ed8",
                  background: "#eff6ff",
                  border: 0,
                  cursor: "pointer",
                  textAlign: "left",
                  overflowWrap: "anywhere",
                }}
              >
                + Добавить «{store.name}»
              </button>
            )}
            {store.status === "ready" && !store.options.length && !store.canAdd && <small>Введите название</small>}
          </div>
        )}
      </div>
    </div>
  ),
);
