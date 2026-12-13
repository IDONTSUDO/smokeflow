import { makeAutoObservable } from 'mobx';

import { tableColumnsRepository, type TableColumn } from '../repository/table_columns_repository';

export class TableColumnsStore {
  columns: TableColumn[];
  columnError = '';

  constructor(readonly table: string, private readonly defaults: TableColumn[]) {
    this.columns = this.defaultColumns();
    tableColumnsRepository.read(table).fold(
      saved => {
        const remaining = new Map(this.columns.map(column => [column.key, column]));
        const ordered = saved.filter(column => remaining.delete(column.key));
        const merged = [...ordered, ...remaining.values()];
        if (merged.some(column => column.visible)) this.columns = merged;
      },
      error => { this.columnError = error; },
    );
    makeAutoObservable(this, {}, { autoBind: true });
  }

  matches(table: string, defaults: TableColumn[]) {
    return this.table === table && this.defaults.length === defaults.length
      && defaults.every(({ key, visible }, i) =>
        this.defaults[i].key === key && this.defaults[i].visible === visible);
  }

  private defaultColumns() {
    const columns = this.defaults.map(column => ({ ...column }));
    if (columns.length && !columns.some(column => column.visible)) columns[0].visible = true;
    return columns;
  }

  get visibleColumns() {
    return this.columns.filter(column => column.visible);
  }

  private saveColumns() {
    this.columnError = tableColumnsRepository.save(this.table, this.columns).fold(() => '', error => error);
  }

  toggleColumn(column: TableColumn) {
    if (column.visible && this.visibleColumns.length === 1) return;
    column.visible = !column.visible;
    this.saveColumns();
  }

  moveColumn(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (!this.columns[index] || !this.columns[target]) return;
    this.columns.splice(target, 0, ...this.columns.splice(index, 1));
    this.saveColumns();
  }

  resetColumns() {
    this.columns = this.defaultColumns();
    this.saveColumns();
  }
}
