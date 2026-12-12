import { CrudMode } from "../../store/base_store";
import type { CrudFormStore } from "../../store/base_store";
import type { IPagination } from "../../model/pagination";
import { TextV2 } from "../text/text";
import { Loader } from "../loader/loader";
import { observer } from "mobx-react-lite";
import { CoreTable } from "../table/table";
import { ModalV2 } from "../modal/modal";
import { Pagination } from "../pagination/pagination";
import type { ClassConstructor } from "class-transformer";
import React, { useEffect } from "react";
import { CrudTableActions, CrudTableToolbar } from "./crud_table_toolbar";

type CrudPageCreateStore = {
  models: () => object[] | undefined;
  page: IPagination<object> | null;
  isLoading: boolean;
  isSavingEdit: boolean;
  isModalOpen: boolean;
  editError: string;
  error?: string;
  selectPage: (page: number) => void;
  modalShow: () => void;
  modalCancel: () => void;
};

export const CrudPage: React.FC<{
  feature: string;
  isNeedHttpError?: boolean;
  isNeedTable?: boolean;
  body?: React.ReactNode;
  store: CrudFormStore<any, any> | CrudPageCreateStore;
  defaultHiddenColumns?: string[];
  tableStatus?: React.ReactNode;
  tableSearch?: Omit<React.ComponentProps<typeof CrudTableToolbar>, "children">;
  modalLabelledBy?: string;
  missingKey?: string[];
  pageName?: string;
  instanceModel?: object;
  isEditable?: boolean;
  editableComponent?: React.ReactNode;
  createButton?: boolean;
  searchByField?: { [key: string]: () => React.ReactNode };
  isNeedDelete?: boolean;
  modalStyle?: React.CSSProperties;
  addingColumns?: { name: string; jsx: (el: any) => React.ReactNode }[];
  mappedColumns?: {
    name: string;
    mapper: (date: any) => React.ReactNode;
  }[];
  replacedJSXColumns?: { name: string; jsx: (p: any) => React.ReactNode }[];
  replacedColumns?:
    | {
        name: string;
        replace: string;
      }[]
    | undefined;
}> = observer(
  ({
    store,
    defaultHiddenColumns,
    tableStatus,
    tableSearch,
    modalLabelledBy,
    missingKey,
    replacedColumns,
    isEditable = true,
    searchByField = {},
    editableComponent,
    instanceModel,
    isNeedDelete,
    pageName,
    mappedColumns,
    modalStyle,
    replacedJSXColumns,
    addingColumns,
    feature,
    isNeedTable = true,
    body,
    isNeedHttpError = true,
  }) => {
    const crudStore = "currentMode" in store ? store : undefined;
    const fieldReplace = searchByField[crudStore?.searchByField ?? ""];
    const rows = store.models() ?? [];
    const columns = (
      rows.length
        ? Object.keys(rows[0])
        : (replacedColumns?.map(({ name }) => name) ?? [])
    ).filter((name) => !missingKey?.includes(name));
    useEffect(() => {
      if (crudStore) crudStore.feature = feature;
    }, [crudStore, feature]);
    return (
      <div
        style={{
          minHeight: "100dvh",
          display: "flex",
          flexDirection: "column",
        }}
      >
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            paddingLeft: 20,
            paddingRight: 20,
            // justifyContent: "space-between",
          }}
        >
          <div style={{ height: 10 }} />
          <TextV2 style={{ fontSize: "1.5rem" }} text={pageName ?? ""} />
          <div style={{ height: 10 }} />

          {isNeedTable ? (
            <>
              {crudStore ? (
                <CrudTableToolbar
                  searchInput={fieldReplace?.()}
                  options={Object.keys(crudStore.models()?.at(0) ?? {})
                    .filter((name) => !missingKey?.includes(name))
                    .map((name) => ({
                      value: name,
                      label:
                        replacedColumns?.find((column) => column.name === name)
                          ?.replace ?? (replacedColumns ? name : ""),
                    }))}
                  field={crudStore.searchByField ?? ""}
                  onFieldChange={(value) => {
                    crudStore.searchByField = value;
                  }}
                  onQueryChange={(text) => crudStore.findBy(text)}
                  onSearch={() => crudStore.onClickFindButton()}
                >
                  <CrudTableActions
                    onCreate={() => {
                      if (
                        crudStore.currentMode === CrudMode.edit &&
                        typeof instanceModel === "function"
                      ) {
                        crudStore.loadClassInstance(
                          instanceModel as ClassConstructor<any>,
                          {},
                        );
                      }
                      crudStore.currentMode = CrudMode.create;
                      crudStore.editError = "";
                      crudStore.modalShow();
                    }}
                    onDelete={
                      isNeedDelete !== false
                        ? () => crudStore.setMode(CrudMode.delete)
                        : undefined
                    }
                    onEdit={
                      isEditable ? () => crudStore.setMode(CrudMode.edit) : undefined
                    }
                    active={
                      crudStore.currentMode === CrudMode.edit
                        ? "edit"
                        : crudStore.currentMode === CrudMode.delete
                          ? "delete"
                          : undefined
                    }
                  />
                </CrudTableToolbar>
              ) : tableSearch ? (
                <CrudTableToolbar {...tableSearch}>
                  <CrudTableActions onCreate={store.modalShow} />
                </CrudTableToolbar>
              ) : (
                <div style={{ display: "flex", justifyContent: "flex-end" }}>
                  <CrudTableActions onCreate={store.modalShow} />
                </div>
              )}
            </>
          ) : (
            <> </>
          )}
          {isNeedHttpError ? (
            <>
              {" "}
              <div>
                {store.error !== undefined ? (
                  <div>Ошибка {store.error} </div>
                ) : (
                  <></>
                )}
              </div>
            </>
          ) : (
            <></>
          )}

          {tableStatus}
          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              minWidth: 0,
            }}
          >
            {store.isLoading &&
            store.models !== undefined &&
            store.models()?.at(0) !== undefined ? (
              <Loader />
            ) : (
              <>
                {isNeedTable ? (
                  <>
                    <div style={{ height: 20 }}></div>
                    {crudStore?.currentMode === CrudMode.edit && (
                      <TextV2
                        text="Выберите строку для редактирования"
                        style={{ marginBottom: 8 }}
                      />
                    )}
                    <CoreTable
                      tableKey={feature}
                      defaultHiddenColumns={defaultHiddenColumns}
                      addingColumns={addingColumns}
                      replacedJSXColumns={replacedJSXColumns}
                      missingKey={missingKey}
                      replacedColumns={replacedColumns}
                      mappedColumns={mappedColumns}
                      onClick={(index) => {
                        if (crudStore?.currentMode === CrudMode.edit) {
                          crudStore.editError = "";
                          crudStore.loadClassInstance(
                            instanceModel as ClassConstructor<any>,
                            crudStore.models()!.at(index),
                          );
                          // if(this.viewModel)
                          if (Object.hasOwn(crudStore.viewModel, "fromServer")) {
                            crudStore.viewModel.fromServer();
                          }
                          crudStore.modalShow();
                        }
                        if (crudStore?.currentMode === CrudMode.delete) {
                          crudStore.delete(crudStore.models()!.at(index).id);
                        }
                      }}
                      columns={columns}
                      source={rows}
                      emptyText="Нет записей"
                    />
                  </>
                ) : (
                  <>{body}</>
                )}
              </>
            )}
            {isNeedTable && store.page && (
              <Pagination
                currentPage={store.page.currentPage}
                totalPages={store.page.totalPages}
                totalCount={store.page.totalCount}
                onPageChange={store.selectPage}
                busy={store.isLoading || store.isSavingEdit}
              />
            )}
          </div>
        </div>

        <ModalV2
          style={modalStyle}
          isOpen={store.isModalOpen}
          ariaLabelledBy={modalLabelledBy}
          onClose={() => {
            if (store.isSavingEdit) return;
            if (crudStore && typeof instanceModel === "function") {
              crudStore.viewModel = new (instanceModel as ClassConstructor<unknown>)();
            }
            store.modalCancel();
          }}
          children={
            <>
              {editableComponent}
              {store.editError && (
                <div role="alert" style={{ marginTop: 8 }}>
                  <TextV2 text={store.editError} color="#b42318" />
                </div>
              )}
            </>
          }
        />
      </div>
    );
  },
);
