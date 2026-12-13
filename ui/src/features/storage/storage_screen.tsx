import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";

import { CrudPage } from "../../core/ui/page/crud_page";
import { columnLabels, storageFields, type StorageItem } from "./storage_model";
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
      addingColumns={[{
        name: "Действия",
        jsx: (item: StorageItem) => (
          <button type="button" onClick={() => store.edit(item)} disabled={store.isSavingEdit || store.isLoading}
            aria-label={`Редактировать позицию ${item.name}`}
            style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", background: "#fff", color: "#1d4ed8", cursor: "pointer" }}>
            Изменить
          </button>
        ),
      }]}
      isNeedDelete={false}
      missingKey={["id"]}
      mappedColumns={["productType", "category", "brand"].map(name => ({ name, mapper: (value: string | null) => value ?? "—" }))}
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
            void store.save();
          }}
          style={{ margin: 0 }}
        >
          <h2
            id="storage-create-title"
            style={{ margin: "0 0 12px", fontSize: 18 }}
          >
            {store.editing ? "Редактирование позиции" : "Новая позиция"}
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
              key === "unitsOfMeasurement" || key === "productType" || key === "category" || key === "brand" ? (
                <CatalogInput key={key} store={store.catalogs[key]} label={label} maxLength={maxLength} />
              ) : <label key={key} style={{ display: "grid", gap: 4, gridColumn: key === "name" ? "1 / -1" : undefined }}>
                {key === "initialBalance" && store.editing ? "Фактический остаток" : label}
                <input
                  required
                  autoFocus={key === "name"}
                  maxLength={key === "initialBalance" && store.editing ? 17 : maxLength}
                  value={store.draft[key]}
                  inputMode={key === "name" ? undefined : key === "initialBalance" && !store.editing ? "numeric" : "decimal"}
                  placeholder={key === "unitCost" ? "Например, 12,50" : undefined}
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
              {store.isSavingEdit ? "Сохраняем…" : store.editing ? "Сохранить" : "Добавить на склад"}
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
