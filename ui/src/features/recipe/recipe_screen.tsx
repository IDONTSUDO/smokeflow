import type { RecipeAvailability } from "./recipe_availability";
import { observer } from "mobx-react-lite";
import { useEffect, useState } from "react";
import { CrudPage } from "../../core/ui/page/crud_page";
import { Pagination } from "../../core/ui/pagination/pagination";
import { recipeFields } from "./recipe_model";
import { rubles, type RecipeResult } from "./recipe_pricing";
import { RecipeStore } from "./recipe_store";

export const RecipeScreenPath = "/recipe";

const ResultLabel = ({ result }: { result: RecipeResult }) => (
  <strong
    style={{
      color:
        result.sign > 0 ? "#067647" : result.sign < 0 ? "#b42318" : "#475569",
      whiteSpace: "nowrap",
    }}
  >
    {result.text}
  </strong>
);

export const RecipeScreen = observer(() => {
  const [store] = useState(() => new RecipeStore());
  useEffect(() => {
    void store.load();
    const refresh = () => {
      if (!document.hidden) void store.refresh();
    };
    const timer = window.setInterval(refresh, 30000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, [store]);

  return (
    <CrudPage
      pageName="Рецепты"
      feature="recipe"
      store={store}
      replacedColumns={[
        ...recipeFields.map(({ value, label }) => ({
          name: value,
          replace: label,
        })),
        { name: "salePrice", replace: "Цена продажи" },
        { name: "cost", replace: "Себестоимость" },
        { name: "margin", replace: "Маржа" },
        { name: "result", replace: "Результат" },
        { name: "availability", replace: "Можно приготовить" },
      ]}
      mappedColumns={[
        {
          name: "description",
          mapper: ({ id, text }: { id: number; text: string | null }) => (
            <button
              type="button"
              title="Изменить описание"
              onClick={() => store.edit(id, "description")}
              style={{
                display: "-webkit-box",
                WebkitLineClamp: 3,
                WebkitBoxOrient: "vertical",
                overflow: "hidden",
                minWidth: 130,
                maxWidth: 320,
                whiteSpace: "pre-wrap",
                overflowWrap: "anywhere",
                textAlign: "left",
                background: "none",
                border: 0,
                padding: 0,
                color: text ? "#334155" : "#1d4ed8",
                font: "inherit",
                cursor: "pointer",
              }}
            >
              {text || "Добавить описание"}
            </button>
          ),
        },
        {
          name: "tags",
          mapper: (tags: string[]) =>
            tags.length ? (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 4,
                  minWidth: 100,
                }}
              >
                {tags.map((tag) => (
                  <span
                    key={tag}
                    style={{
                      background: "#ede9fe",
                      color: "#5b21b6",
                      padding: "3px 8px",
                      borderRadius: 12,
                      overflowWrap: "anywhere",
                    }}
                  >
                    {tag}
                  </span>
                ))}
              </div>
            ) : (
              "—"
            ),
        },
        {
          name: "components",
          mapper: (text: string) => (
            <div style={{ whiteSpace: "pre-line", lineHeight: 1.7 }}>
              {text}
            </div>
          ),
        },
        {
          name: "salePrice",
          mapper: ({ id, text }: { id: number; text: string }) => (
            <button
              type="button"
              title="Изменить цену"
              onClick={() => store.edit(id, "price")}
              style={{
                background: "none",
                padding: 0,
                border: 0,
                borderBottom: "1px dashed",
                color: "#1d4ed8",
                cursor: "pointer",
                whiteSpace: "nowrap",
                font: "inherit",
              }}
            >
              {text}
            </button>
          ),
        },
        {
          name: "availability",
          mapper: ({ available, label, missing }: RecipeAvailability) => (
            <div style={{ minWidth: 145, display: "grid", gap: 4 }}>
              <strong style={{ color: available ? "#067647" : "#b42318" }}>
                {label}
              </strong>
              {missing && (
                <small
                  style={{
                    whiteSpace: "pre-line",
                    color: "#475569",
                    overflowWrap: "anywhere",
                  }}
                >
                  {missing}
                </small>
              )}
            </div>
          ),
        },
        {
          name: "result",
          mapper: (result: RecipeResult) => <ResultLabel result={result} />,
        },
      ]}
      tableStatus={
        <>
          {store.refreshError && (
            <p role="alert">
              {store.refreshError}{" "}
              <button type="button" onClick={() => void store.refresh()}>
                Обновить
              </button>
            </p>
          )}
          {store.isLoading && <p role="status">Загружаем рецепты…</p>}
          {store.loadError && (
            <p role="alert">
              {store.loadError}{" "}
              <button onClick={() => void store.load()}>Повторить</button>
            </p>
          )}
        </>
      }
      modalLabelledBy="recipe-title"
      modalStyle={{
        width: "min(660px, calc(100% - 32px))",
        maxHeight: "calc(100% - 32px)",
        boxSizing: "border-box",
        borderRadius: 12,
      }}
      editableComponent={
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void store.save();
          }}
        >
          <h2 id="recipe-title" style={{ margin: "0 0 16px", fontSize: 20 }}>
            {store.editing
              ? `${store.editingDescription ? "Описание" : "Цена продажи"} · ${store.editing.name}`
              : "Новый рецепт"}
          </h2>
          <fieldset
            disabled={store.isSavingEdit}
            style={{
              display: "grid",
              gap: 12,
              minWidth: 0,
              padding: 0,
              margin: 0,
              border: 0,
            }}
          >
            {!store.editing && (
              <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
                Название рецепта
                <input
                  autoFocus
                  required
                  maxLength={200}
                  value={store.name}
                  onChange={(e) => store.setName(e.target.value)}
                  style={{
                    padding: 10,
                    border: "1px solid #b8c7da",
                    borderRadius: 6,
                    minWidth: 0,
                  }}
                />
              </label>
            )}
            {(!store.editing || store.editingDescription) && (
              <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
                Описание
                <textarea
                  rows={store.editingDescription ? 7 : 3}
                  autoFocus={store.editingDescription}
                  placeholder="Способ приготовления или заметки"
                  value={store.description}
                  onChange={(event) => store.setDescription(event.target.value)}
                  style={{
                    minWidth: 0,
                    padding: 10,
                    font: "inherit",
                    fontWeight: 400,
                    resize: "vertical",
                    border: "1px solid #b8c7da",
                    borderRadius: 6,
                  }}
                />
              </label>
            )}
            {!store.editing && (
              <>
                <div style={{ display: "grid", gap: 6 }}>
                  <label htmlFor="recipe-tags" style={{ fontWeight: 600 }}>
                    Теги
                  </label>
                  <div style={{ display: "flex", gap: 8 }}>
                    <input
                      id="recipe-tags"
                      autoComplete="off"
                      placeholder="Например, вкусно"
                      value={store.tags.input}
                      onChange={(event) =>
                        store.tags.setInput(event.target.value)
                      }
                      onFocus={() => void store.tags.suggest()}
                      onKeyDown={(event) => {
                        if (
                          event.key === "Enter" &&
                          !event.nativeEvent.isComposing
                        ) {
                          event.preventDefault();
                          store.tags.add();
                        }
                      }}
                      style={{
                        flex: 1,
                        minWidth: 0,
                        padding: 10,
                        border: "1px solid #b8c7da",
                        borderRadius: 6,
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => store.tags.add()}
                      style={{
                        background: "#eff6ff",
                        color: "#1d4ed8",
                        border: 0,
                        borderRadius: 6,
                        padding: "0 12px",
                        cursor: "pointer",
                      }}
                    >
                      Добавить тег
                    </button>
                  </div>
                  {store.tags.error && (
                    <small role="alert">{store.tags.error}</small>
                  )}
                  {!!store.tags.selected.length && (
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                      {store.tags.selected.map((tag) => (
                        <button
                          type="button"
                          key={tag}
                          aria-label={`Убрать тег ${tag}`}
                          onClick={() => store.tags.remove(tag)}
                          style={{
                            border: 0,
                            background: "#ede9fe",
                            color: "#5b21b6",
                            padding: "5px 10px",
                            borderRadius: 14,
                            cursor: "pointer",
                            overflowWrap: "anywhere",
                          }}
                        >
                          {tag} ×
                        </button>
                      ))}
                    </div>
                  )}
                  {!!store.tags.suggestions.length && (
                    <div
                      style={{
                        display: "flex",
                        gap: 6,
                        flexWrap: "wrap",
                        maxHeight: 90,
                        overflowY: "auto",
                      }}
                    >
                      {store.tags.suggestions.map((tag) => (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => store.tags.add(tag)}
                          style={{
                            border: "1px solid #cbd5e1",
                            background: "white",
                            color: "#334155",
                            borderRadius: 14,
                            padding: "4px 9px",
                            cursor: "pointer",
                            overflowWrap: "anywhere",
                          }}
                        >
                          + {tag}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
                  Компоненты со склада
                  <input
                    type="search"
                    maxLength={200}
                    placeholder="Найти по наименованию"
                    autoComplete="off"
                    value={store.stockQuery}
                    onChange={(e) => store.setStockQuery(e.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") event.preventDefault();
                    }}
                    style={{
                      padding: 10,
                      border: "1px solid #b8c7da",
                      borderRadius: 6,
                      minWidth: 0,
                    }}
                  />
                </label>
                {store.searching && <span role="status">Поиск на складе…</span>}
                {store.stockError && (
                  <div role="alert">
                    {store.stockError}{" "}
                    <button
                      type="button"
                      onClick={() => void store.loadStock()}
                    >
                      Повторить
                    </button>
                  </div>
                )}
                {store.stockPage && (
                  <div>
                    <div
                      style={{
                        maxHeight: 165,
                        overflowY: "auto",
                        border: "1px solid #e2e8f0",
                        borderRadius: 8,
                      }}
                    >
                      {!store.stockPage.data.length && (
                        <div style={{ padding: 12, color: "#64748b" }}>
                          На складе ничего не найдено
                        </div>
                      )}
                      {store.stockPage.data.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          disabled={store.hasItem(item.id)}
                          onClick={() => store.add(item)}
                          style={{
                            width: "100%",
                            background: store.hasItem(item.id)
                              ? "#f1f5f9"
                              : "white",
                            display: "flex",
                            gap: 12,
                            alignItems: "center",
                            padding: 10,
                            textAlign: "left",
                            border: 0,
                            borderBottom: "1px solid #edf2f7",
                            cursor: store.hasItem(item.id)
                              ? "default"
                              : "pointer",
                            color: "#1e293b",
                          }}
                        >
                          <span style={{ flex: 1, overflowWrap: "anywhere" }}>
                            {item.name}
                            <small
                              style={{
                                display: "block",
                                marginTop: 3,
                                color: "#64748b",
                              }}
                            >
                              № {item.id} ·{" "}
                              {item.productType && `${item.productType} · `}
                              Остаток {item.actualBalance}{" "}
                              {item.unitsOfMeasurement}
                            </small>
                          </span>
                          <span
                            style={{
                              color: store.hasItem(item.id)
                                ? "#64748b"
                                : "#1d4ed8",
                            }}
                          >
                            {store.hasItem(item.id)
                              ? "Добавлено"
                              : "+ Добавить"}
                          </span>
                        </button>
                      ))}
                    </div>
                    {store.stockPage.totalPages > 1 && (
                      <Pagination
                        currentPage={store.stockPage.currentPage}
                        totalCount={store.stockPage.totalCount}
                        totalPages={store.stockPage.totalPages}
                        onPageChange={store.loadStock}
                      />
                    )}
                  </div>
                )}
                <strong>Расход на одно приготовление</strong>
                {!store.components.length && (
                  <span style={{ color: "#64748b", fontSize: 14 }}>
                    Выберите компоненты из списка выше.
                  </span>
                )}
                {store.components.map(({ item, quantity }, index) => (
                  <div
                    key={item.id}
                    style={{
                      display: "flex",
                      gap: 8,
                      flexWrap: "wrap",
                      alignItems: "center",
                    }}
                  >
                    <span
                      style={{ flex: "1 1 150px", overflowWrap: "anywhere" }}
                    >
                      {item.name}
                      <small style={{ display: "block", color: "#64748b" }}>
                        {rubles(item.unitCost)} за 1 {item.unitsOfMeasurement}
                      </small>
                    </span>
                    <input
                      required
                      inputMode="decimal"
                      placeholder="0"
                      aria-label={`Расход — ${item.name}`}
                      value={quantity}
                      onChange={(e) => store.setQuantity(index, e.target.value)}
                      style={{
                        width: 94,
                        padding: 8,
                        textAlign: "right",
                        border: "1px solid #b8c7da",
                        borderRadius: 6,
                      }}
                    />
                    <span style={{ minWidth: 48, overflowWrap: "anywhere" }}>
                      {item.unitsOfMeasurement}
                    </span>
                    <button
                      type="button"
                      aria-label={`Убрать ${item.name}`}
                      onClick={() => store.remove(item.id)}
                      style={{
                        color: "#b42318",
                        cursor: "pointer",
                        background: "transparent",
                        border: 0,
                        fontSize: 20,
                      }}
                    >
                      ×
                    </button>
                  </div>
                ))}
              </>
            )}
            {!store.editingDescription && (
              <>
                <label style={{ display: "grid", gap: 6, fontWeight: 600 }}>
                  Цена продажи, ₽
                  <input
                    inputMode="decimal"
                    autoFocus={!!store.editing}
                    placeholder="Например, 350,00"
                    value={store.salePrice}
                    onChange={(event) => store.setPrice(event.target.value)}
                    style={{
                      padding: 10,
                      border: "1px solid #b8c7da",
                      borderRadius: 6,
                      minWidth: 0,
                    }}
                  />
                </label>
                <div
                  aria-live="polite"
                  style={{
                    display: "flex",
                    flexWrap: "wrap",
                    justifyContent: "space-between",
                    gap: 14,
                    padding: 14,
                    borderRadius: 8,
                    background: "#f1f5f9",
                    fontVariantNumeric: "tabular-nums",
                  }}
                >
                  <div style={{ display: "grid", gap: 4 }}>
                    <small>Себестоимость</small>
                    <strong>{store.pricing.cost}</strong>
                  </div>
                  <div style={{ display: "grid", gap: 4 }}>
                    <small>Маржа</small>
                    <strong>{store.pricing.margin}</strong>
                  </div>
                  <div style={{ display: "grid", gap: 4 }}>
                    <small>Результат за порцию</small>
                    <ResultLabel result={store.pricing.result} />
                  </div>
                </div>
                <small style={{ color: "#64748b" }}>
                  В расчёте учтена только стоимость компонентов по текущим ценам
                  склада.
                </small>
              </>
            )}
          </fieldset>
          <div
            style={{
              display: "flex",
              gap: 8,
              justifyContent: "flex-end",
              marginTop: 20,
            }}
          >
            <button
              type="button"
              disabled={store.isSavingEdit}
              onClick={store.modalCancel}
              style={{
                padding: "9px 14px",
                background: "white",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                cursor: "pointer",
              }}
            >
              Отмена
            </button>
            <button
              type="submit"
              disabled={store.isSavingEdit || store.isLoading}
              style={{
                padding: "9px 14px",
                background: "#1d4ed8",
                color: "white",
                borderRadius: 6,
                border: 0,
                cursor: "pointer",
              }}
            >
              {store.isSavingEdit
                ? "Сохраняем…"
                : store.editingDescription
                  ? "Сохранить описание"
                  : store.editing
                    ? "Сохранить цену"
                    : "Сохранить рецепт"}
            </button>
          </div>
        </form>
      }
    />
  );
});
