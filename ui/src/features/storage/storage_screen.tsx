import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

import { CrudPage } from "../../core/ui/page/crud_page";
import { columnLabels, storageFields } from "./storage_model";
import { CatalogInput } from "./catalog_input";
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
      mappedColumns={[{ name: "productType", mapper: (type: string | null) => type ?? "—" }]}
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
              key === "unitsOfMeasurement" || key === "productType" ? (
                <CatalogInput key={key} store={store.catalogs[key]} label={label} maxLength={maxLength} />
              ) : <label key={key} style={{ display: "grid", gap: 4, gridColumn: key === "name" ? "1 / -1" : undefined }}>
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
              {store.isSavingEdit ? "Сохраняем…" : "Добавить на склад"}
            </button>
          </div>
        </form>
      }
      tableStatus={
        <>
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
