import type { ReactNode } from "react";
import { Button, ButtonType } from "../button/Button";
import { InputV3 } from "../input/input_v3";
import { SelectV3 } from "../select/select_v3";

type CrudTableToolbarProps = {
  searchInput?: ReactNode;
  options: { value: string; label: string }[];
  field: string;
  query?: string;
  onFieldChange: (field: string) => void;
  onQueryChange: (query: string) => void;
  onSearch: () => void;
  children: ReactNode;
};

export const CrudTableToolbar = ({
  searchInput,
  options,
  field,
  query,
  onFieldChange,
  onQueryChange,
  onSearch,
  children,
}: CrudTableToolbarProps) => (
  options.length === 0 ? (
    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>{children}</div>
  ) : <div style={{ display: "flex", width: "100%" }}>
    <div style={{ display: "flex", gap: "calc(0.25rem * 2)", flex: 1, minWidth: 0 }}>
      {searchInput ?? (
        <InputV3
          style={{ width: "100%" }}
          placeHolderType=""
          placeholder="Поиск по полю"
          value={query}
          onChange={onQueryChange}
        />
      )}
      <Button text="Поиск" type={ButtonType.gray} onClick={onSearch} />
      {options.length > 6 ? (
        <select
          aria-label="Поле поиска"
          title={options.find(option => option.value === field)?.label}
          value={field}
          onChange={event => onFieldChange(event.currentTarget.value)}
          style={{
            flexShrink: 0, maxWidth: "45%", minWidth: 120, height: 40,
            padding: "0 10px", background: "white", color: "#1e293b",
            border: "1px solid #e2e8f0", borderRadius: 5, fontSize: 14, cursor: "pointer",
          }}
        >
          <option value="" disabled hidden>Поле поиска</option>
          {options.map(option => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      ) : (
        <SelectV3
          options={options}
          value={field}
          onChange={onFieldChange}
          placeholder="Поле поиска"
          ariaLabel="Поле поиска"
          style={{ width: "auto", minWidth: 132, flexShrink: 0 }}
          menuStyle={{ width: "max-content", minWidth: "100%", maxWidth: 240, right: "auto", boxSizing: "border-box" }}
        />
      )}
    </div>
    <div style={{ width: 20, display: "grid", placeItems: "center" }}>
      <div style={{ width: 1.5, height: 18, backgroundColor: "oklch(92.9% 0.013 255.508)" }} />
    </div>
    <div style={{ display: "flex", gap: "calc(0.25rem * 2)" }}>{children}</div>
  </div>
);

export const CrudTableActions = ({ onCreate, onDelete, onEdit, active }: {
  onCreate: () => void;
  onDelete?: () => void;
  onEdit?: () => void;
  active?: "delete" | "edit";
}) => (
  <>
    <Button text="Создать" width={100} onClick={onCreate} />
    {onDelete && (
      <Button
        text="Удалить"
        type={ButtonType.delete}
        width={100}
        onClick={onDelete}
        style={active === "delete" ? { backgroundColor: "#fff1f2" } : undefined}
      />
    )}
    {onEdit && (
      <Button
        text="Редактировать"
        width={130}
        onClick={onEdit}
        style={active === "edit" ? { backgroundColor: "#e2e8f1" } : undefined}
      />
    )}
  </>
);
