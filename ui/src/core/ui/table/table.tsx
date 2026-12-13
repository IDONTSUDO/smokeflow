import { observer } from "mobx-react-lite";
import { useId, useRef, useState } from "react";

import { TableColumnsStore } from "../../store/table_columns_store";
import { TextV2 } from "../text/text";
import "./table.css";

type CoreTableProps = {
  tableKey: string;
  columnStore?: TableColumnsStore;
  defaultHiddenColumns?: string[];
  columns: string[];
  source: object[];
  emptyText?: string;
  missingKey?: string[];
  replacedJSXColumns?: { name: string; jsx: (el: any) => React.ReactNode }[];
  addingColumns?: { name: string; jsx: (el: any) => React.ReactNode }[];
  replacedColumns?: { name: string; replace: string }[];
  onClick?: (index: number) => void;
  mappedColumns?: { name: string; mapper: (date: any) => React.ReactNode }[] | undefined;
  numericColumns?: string[];
};

export const useTableColumns = (table: string, columns: string[], hidden: string[] = [], keepSchema = false) => {
  const defaults = columns.map(key => ({ key, visible: !hidden.includes(key) }));
  const [store, setStore] = useState(() => new TableColumnsStore(table, defaults));
  if ((keepSchema && store.table === table && store.columns.length) || store.matches(table, defaults)) return store;
  const next = new TableColumnsStore(table, defaults);
  setStore(next);
  return next;
};

export const CoreTable = (props: CoreTableProps) => props.columnStore
  ? <TableView {...props} store={props.columnStore} />
  : <StandaloneTable {...props} />;

const StandaloneTable = (props: CoreTableProps) => {
  const store = useTableColumns(props.tableKey,
    props.columns.filter(key => !props.missingKey?.includes(key)), props.defaultHiddenColumns);
  return <TableView {...props} store={store} />;
};

const TableView = observer(({
  store,
  source,
  emptyText,
  onClick,
  replacedColumns,
  mappedColumns,
  addingColumns = [],
  numericColumns = Object.entries(source[0] ?? {})
    .filter(([, value]) => typeof value === "number")
    .map(([name]) => name),
}: CoreTableProps & { store: TableColumnsStore }) => {
  const columnDialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const columns = store.visibleColumns;
  const labelFor = (key: string) => replacedColumns?.find(column => column.name === key)?.replace ?? key;
  return (
  <div className="core-table">
    <table>
      <thead>
        <tr>
          {columns.map(({ key: name }, index) => {
            const label = labelFor(name);
            return (
              <th key={name} scope="col" className={numericColumns.includes(name) ? "core-table__numeric" : undefined}>
                {index === 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <button type="button" aria-label="Настроить колонки" title="Настроить колонки"
          aria-haspopup="dialog" onClick={() => columnDialog.current?.showModal()}
          style={{ display: "grid", placeItems: "center", width: 28, height: 28, marginBlock: -6,
            border: "1px solid #cbd5e1", borderRadius: 6, background: "white", color: "#334155", cursor: "pointer" }}>
          <svg aria-hidden="true" width="16" height="16" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.6">
            <rect x="1.75" y="3" width="16.5" height="14" rx="2" />
            <path d="M7.25 3v14M12.75 3v14" />
          </svg>
        </button>
                    <span style={{ flex: 1 }}>{label.toUpperCase()}</span>
                  </div>
                ) : label.toUpperCase()}
              </th>
            );
          })}
          {addingColumns.map(({ name }) => (
            <th key={name} scope="col" className="core-table__action">
              {name.toUpperCase()}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {source.length === 0 && emptyText && (
          <tr>
            <td colSpan={Math.max(1, columns.length + addingColumns.length)} className="core-table__empty">
              <TextV2 text={emptyText} color="#64748b" />
            </td>
          </tr>
        )}
        {source.map((row, index) => (
          <tr key={index}>
            {columns.map(({ key: name }) => {
                const value = (row as Record<string, React.ReactNode>)[name];
                const mapper = mappedColumns?.find((column) => column.name === name);
                return (
                  <td
                    key={name}
                    className={numericColumns.includes(name) ? "core-table__numeric" : undefined}
                    onClick={() => onClick?.(index)}
                  >
                    {mapper ? mapper.mapper(value) : value}
                  </td>
                );
              })}
            {addingColumns.map(({ name, jsx }) => (
              <td key={name} className="core-table__action">{jsx(row)}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
          <dialog ref={columnDialog} aria-labelledby={titleId}
            style={{ width: "min(360px, calc(100% - 32px))", boxSizing: "border-box", margin: "auto",
              padding: 18, border: "1px solid #e2e8f0", borderRadius: 12, color: "#334155", boxShadow: "0 12px 48px #0f172a33" }}>
            <h2 id={titleId} style={{ margin: "0 0 16px", fontSize: 17 }}>
              Колонки ({store.visibleColumns.length} из {store.columns.length})
            </h2>
            <div style={{ display: "grid", gap: 8 }}>
              {store.columns.map((column, index) => (
                <div key={column.key} style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <label style={{ flex: 1, display: "flex", gap: 8, alignItems: "center", fontSize: 14 }}>
                    <input type="checkbox" checked={column.visible}
                      disabled={column.visible && store.visibleColumns.length === 1}
                      onChange={() => store.toggleColumn(column)} />
                    {labelFor(column.key)}
                  </label>
                  {([-1, 1] as const).map(direction => (
                    <button key={direction} type="button"
                      aria-label={`${labelFor(column.key)} — ${direction === -1 ? "влево" : "вправо"}`}
                      disabled={!store.columns[index + direction]}
                      onClick={() => store.moveColumn(index, direction)}
                      style={{ width: 32, height: 30, background: "#f8fafc", border: "1px solid #cbd5e1", borderRadius: 6, cursor: "pointer" }}>
                      {direction === -1 ? "↑" : "↓"}
                    </button>
                  ))}
                </div>
              ))}
            </div>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginTop: 16 }}>
              <button type="button" onClick={store.resetColumns}
                style={{ justifySelf: "start", background: "transparent", border: 0, color: "#1d4ed8", cursor: "pointer" }}>
                Сбросить настройки
              </button>
              <button type="button" onClick={() => columnDialog.current?.close()}
                style={{ background: "#0f172a", color: "white", border: 0, borderRadius: 6, padding: "8px 14px", cursor: "pointer" }}>
                Готово
              </button>
            </div>
          </dialog>
          {store.columnError && <p role="alert">{store.columnError}</p>}
  </div>
);
});
