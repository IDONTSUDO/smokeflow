import { TextV2 } from "../text/text";
import "./table.css";

export const CoreTable: React.FC<{
  columns: string[];
  source: object[];
  emptyText?: string;
  missingKey?: string[];
  replacedJSXColumns?: { name: string; jsx: (el: any) => React.ReactNode }[];
  addingColumns?: { name: string; jsx: (el: any) => React.ReactNode }[];
  replacedColumns?: { name: string; replace: string }[];
  onClick?: (index: number) => void;
  mappedColumns: { name: string; mapper: (date: any) => React.ReactNode }[] | undefined;
  numericColumns?: string[];
}> = ({
  columns,
  source,
  emptyText,
  onClick,
  replacedColumns,
  mappedColumns,
  missingKey,
  addingColumns = [],
  numericColumns = Object.entries(source[0] ?? {})
    .filter(([, value]) => typeof value === "number")
    .map(([name]) => name),
}) => (
  <div className="core-table">
    <table>
      <thead>
        <tr>
          {columns.map((name) => {
            const label = replacedColumns?.find((column) => column.name === name)?.replace ?? name;
            return (
              <th key={name} scope="col" className={numericColumns.includes(name) ? "core-table__numeric" : undefined}>
                {label.toUpperCase()}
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
            {Object.entries(row)
              .filter(([name]) => !missingKey?.includes(name))
              .map(([name, value]) => {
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
  </div>
);
