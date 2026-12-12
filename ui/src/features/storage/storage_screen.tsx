import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

import { CrudPage } from "../../core/ui/page/crud_page";
import { columnLabels, storageFields, storageSearchFields } from "./storage_model";
import { StorageStore } from "./storage_store";

export const StorageScreenPath = "/storage";

export const StorageScreen = observer(() => {
  const [store] = useState(() => new StorageStore());
  useEffect(() => {
    void store.load();
  }, [store]);

  return (
    <CrudPage
      feature="storage"
      pageName="Склад"
      store={store}
      isEditable={true}
      isNeedDelete={false}
      missingKey={["id"]}
      defaultHiddenColumns={["currentBalance"]}
      replacedColumns={Object.entries(columnLabels).map(([name, replace]) => ({ name, replace }))}
      modalLabelledBy="storage-create-title"
      modalStyle={{
        width: "min(540px, calc(100% - 32px))",
        maxHeight: "calc(100% - 32px)",
        boxSizing: "border-box",
      }}
      editableComponent={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void store.create();
          }}
          style={{ margin: 0 }}
        >
          <h2
            id="storage-create-title"
            style={{ margin: "0 0 12px", fontSize: 18 }}
          >
            Новая позиция
          </h2>
          <fieldset
            disabled={store.isSavingEdit}
            style={{
              display: "grid",
              gridTemplateColumns:
                "repeat(auto-fit, minmax(min(100%, 170px), 1fr))",
              gap: 12,
              alignItems: "start",
              border: 0,
              margin: 0,
              padding: 0,
              minWidth: 0,
            }}
          >
            {storageFields.map(({ key, label, maxLength }) => (
              key === "unitsOfMeasurement" ? (
                <div key={key} style={{ display: "grid", gap: 4, minWidth: 0 }}>
                  <label htmlFor="storage-unit">{label}</label>
                  <div
                    onBlur={event => {
                      if (!event.currentTarget.contains(event.relatedTarget)) store.closeUnits();
                    }}
                    onKeyDown={event => {
                      if (event.key === "Escape" && store.unitsOpen) {
                        event.stopPropagation();
                        store.closeUnits();
                      }
                    }}
                    style={{
                      display: "grid", gridTemplateColumns: "minmax(0, 1fr) 38px", minWidth: 0,
                      border: "1px solid #2563eb", borderRadius: 6, background: "#f5f9ff",
                      boxShadow: store.unitsOpen ? "0 0 0 3px #dbeafe" : undefined,
                    }}
                  >
                    <input
                      id="storage-unit"
                      required
                      autoComplete="off"
                      placeholder="Выберите или введите"
                      maxLength={maxLength}
                      value={store.draft[key]}
                      onFocus={() => void store.searchUnits()}
                      onClick={() => { if (!store.unitsOpen) void store.searchUnits(); }}
                      onChange={event => store.setField(key, event.target.value)}
                      style={{ flex: 1, padding: 8, minWidth: 0, border: 0, background: "transparent", color: "#172554" }}
                    />
                    <button
                      type="button"
                      aria-label="Единицы измерения"
                      aria-expanded={store.unitsOpen}
                      onMouseDown={event => {
                        event.preventDefault();
                        event.currentTarget.focus();
                      }}
                      onClick={store.toggleUnits}
                      style={{
                        display: "grid", placeItems: "center", width: 38, padding: 0,
                        cursor: "pointer", background: "#1d4ed8", color: "white",
                        border: 0, borderRadius: "0 5px 5px 0",
                      }}
                    >
                      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"
                        style={{ transform: store.unitsOpen ? "rotate(180deg)" : undefined }}>
                        <path d="M5 8l5 5 5-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                      </svg>
                    </button>
                    {store.unitsOpen && (
                      <div onMouseDown={event => event.preventDefault()} style={{
                        gridColumn: "1 / -1", borderTop: "1px solid #bfdbfe",
                        display: "grid", maxHeight: 120, overflowY: "auto", padding: 4,
                        background: "white", borderRadius: "0 0 5px 5px",
                        gridAutoRows: "max-content",
                      }}>
                        {store.unitStatus === "searching" && !store.units.length && <small role="status">Поиск…</small>}
                        {store.unitError && <small role="alert">{store.unitError}</small>}
                        {store.unitStatus === "error" && (
                          <button type="button" onClick={() => void store.searchUnits(store.unitQuery)}>Повторить поиск</button>
                        )}
                        {store.units.length > 0 && <small style={{ padding: 4, color: "#475569" }}>Из справочника</small>}
                        {store.units.map(unit => (
                          <button key={unit} type="button" onClick={() => store.selectUnit(unit)}
                            style={{ padding: 8, background: unit === store.unitName ? "#dbeafe" : "#f1f5f9", border: 0, borderRadius: 4, color: "#172554", textAlign: "left", cursor: "pointer", overflowWrap: "anywhere" }}>
                            {unit}
                          </button>
                        ))}
                        {store.canAddUnit && (
                          <button type="button" onClick={store.addUnit}
                            style={{ padding: 8, color: "#1d4ed8", background: "#eff6ff", border: 0, cursor: "pointer", textAlign: "left", overflowWrap: "anywhere" }}>
                            + Добавить «{store.unitName}»
                          </button>
                        )}
                        {store.unitStatus === "ready" && !store.units.length && !store.canAddUnit && (
                          <small>Введите название единицы</small>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              ) : <label key={key} style={{ display: "grid", gap: 4 }}>
                {label}
                <input
                  required
                  autoFocus={key === "name"}
                  maxLength={maxLength}
                  value={store.draft[key]}
                  inputMode={
                    key === "initialBalance" || key === "unitCost"
                      ? "numeric"
                      : undefined
                  }
                  onChange={(event) => store.setField(key, event.target.value)}
                  style={{
                    padding: 8,
                    minWidth: 0,
                    border: "1px solid #b8c7da",
                    borderRadius: 6,
                  }}
                />
              </label>
            ))}
          </fieldset>
          <div
            style={{
              display: "flex",
              justifyContent: "flex-end",
              gap: 8,
              marginTop: 16,
            }}
          >
            <button
              type="button"
              disabled={store.isSavingEdit}
              onClick={store.modalCancel}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={store.isSavingEdit || store.isLoading}
              style={{
                padding: "8px 12px",
                border: 0,
                borderRadius: 8,
                background: "#1d4ed8",
                color: "#fff",
              }}
            >
              {store.unitStatus === "saving" ? "Сохраняем единицу…" : store.isSavingEdit ? "Добавляем…" : "Добавить на склад"}
            </button>
          </div>
        </form>
      }
      tableSearch={{
        options: [...storageSearchFields],
        field: store.searchField,
        query: store.searchQuery,
        onFieldChange: store.setSearchField,
        onQueryChange: store.setSearchQuery,
        onSearch: store.search,
      }}
      tableStatus={
        <>
          {store.searchError && <p role="alert">{store.searchError}</p>}
          {store.message && <p role="status">{store.message}</p>}
          {store.isLoading && <p role="status">Загружаем позиции…</p>}
          {store.loadError && (
            <>
              <p role="alert">{store.loadError}</p>
              <button type="button" onClick={() => void store.load()}>
                Повторить загрузку
              </button>
            </>
          )}
        </>
      }
    />
  );
});
