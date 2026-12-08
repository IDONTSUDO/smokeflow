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
  <div style={{ display: "flex", width: "100%" }}>
    <div style={{ display: "flex", gap: "calc(0.25rem * 2)", width: "100%" }}>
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
      <SelectV3
        options={options}
        value={field}
        onChange={onFieldChange}
        placeholder="Поле поиска"
        ariaLabel="Поле поиска"
        style={{ width: "auto", minWidth: 132, flexShrink: 0 }}
        menuStyle={{ width: "max-content", minWidth: "100%", maxWidth: 240, right: "auto", boxSizing: "border-box" }}
      />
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
