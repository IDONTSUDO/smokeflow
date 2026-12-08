import { CrudFormStore, CrudMode } from "../../store/base_store";
import { TextV2 } from "../text/text";
import { Loader } from "../loader/loader";
import { observer } from "mobx-react-lite";
import { CoreTable } from "../table/table";
import { ModalV2 } from "../modal/modal";
import { Pagination } from "../pagination/pagination";
import type { ClassConstructor } from "class-transformer";
import React, { useEffect } from "react";
import { IconType } from "../icon/icon";
import { NavIcon } from "../icon/nav_icon";
import { useNavigate } from "react-router-dom";
import { CrudTableActions, CrudTableToolbar } from "./crud_table_toolbar";

const pages: { icon: IconType; name: string; path?: string; fn?: Function }[] =
  [
    // { icon: IconType.order, name: "Заказы", path: "" },

    { icon: IconType.report, name: "Отчеты", path: "" },
  ];
export const CrudPage: React.FC<{
  feature: string;
  isNeedHttpError: boolean;
  isNeedTable?: boolean;
  body?: React.ReactNode;
  store: CrudFormStore<any, any>;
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
    const n = useNavigate();
    const fieldReplace = searchByField[store.searchByField ?? ""];
    const rows = store.models() ?? [];
    const columns = (rows.length
      ? Object.keys(rows[0])
      : replacedColumns?.map(({ name }) => name) ?? []
    ).filter((name) => !missingKey?.includes(name));
    useEffect(() => {
      store.feature = feature;
    }, []);
    return (
      <div style={{ minHeight: "100dvh", display: "flex", flexDirection: "column" }}>
        <div
          style={{
            display: "flex",
            paddingLeft: 9,
            borderBottom: "1px solid oklch(92.9% 0.013 255.508)",
          }}
        >
          {pages.map((el) => (
            <div
              onClick={() => {
                if (el.fn !== undefined) {
                  el.fn();
                }
                if (el.path !== undefined) {
                  n(el.path);
                }
              }}
              key={el.name}
              style={{
                flex: "0 0 120px",
                boxSizing: "border-box",
                paddingTop: 10,
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                textAlign: "center",
                cursor: "pointer",
              }}
            >
              <NavIcon
                color={
                  pageName === el.name
                    ? "oklch(20.8% 0.042 265.755)"
                    : "#8fa1b9"
                }
                type={el.icon}
                size={24}
                style={{ marginBottom: 4 }}
              />
              <TextV2
                color={pageName === el.name ? undefined : "#8fa1b9"}
                text={el.name}
              />
              <div style={{ height: 5 }}></div>
              <div
                style={{
                  alignSelf: "stretch",
                  borderBottom:
                    pageName !== el.name
                      ? undefined
                      : "2px solid oklch(20.8% 0.042 265.755)",
                }}
              ></div>
            </div>
          ))}
        </div>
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
              <CrudTableToolbar
                searchInput={fieldReplace?.()}
                options={Object.keys(store.models()?.at(0) ?? {})
                  .filter((name) => !missingKey?.includes(name))
                  .map((name) => ({
                    value: name,
                    label:
                      replacedColumns?.find((column) => column.name === name)
                        ?.replace ?? (replacedColumns ? name : ""),
                  }))}
                field={store.searchByField ?? ""}
                onFieldChange={(value) => {
                  store.searchByField = value;
                }}
                onQueryChange={(text) => store.findBy(text)}
                onSearch={() => store.onClickFindButton()}
              >
                <CrudTableActions
                  onCreate={() => {
                    if (store.currentMode === CrudMode.edit && typeof instanceModel === "function") {
                      store.loadClassInstance(instanceModel as ClassConstructor<any>, {});
                    }
                    store.currentMode = CrudMode.create;
                    store.editError = "";
                    store.modalShow();
                  }}
                  onDelete={
                    isNeedDelete !== false
                      ? () => store.setMode(CrudMode.delete)
                      : undefined
                  }
                  onEdit={
                    isEditable ? () => store.setMode(CrudMode.edit) : undefined
                  }
                  active={store.currentMode === CrudMode.edit ? "edit" : store.currentMode === CrudMode.delete ? "delete" : undefined}
                />
              </CrudTableToolbar>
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

          <div style={{ flex: 1, display: "flex", flexDirection: "column", minWidth: 0 }}>
            {store.isLoading &&
            store.models !== undefined &&
            store.models()?.at(0) !== undefined ? (
              <Loader />
            ) : (
              <>
                {isNeedTable ? (
                  <>
                    <div style={{ height: 20 }}></div>
                    {store.currentMode === CrudMode.edit && (
                      <TextV2
                        text="Выберите строку для редактирования"
                        style={{ marginBottom: 8 }}
                      />
                    )}
                    <CoreTable
                      addingColumns={addingColumns}
                      replacedJSXColumns={replacedJSXColumns}
                      missingKey={missingKey}
                      replacedColumns={replacedColumns}
                      mappedColumns={mappedColumns}
                      onClick={(index) => {
                        if (store.currentMode === CrudMode.edit) {
                          store.editError = "";
                          store.loadClassInstance(
                            instanceModel as ClassConstructor<any>,
                            store.models()!.at(index),
                          );
                          // if(this.viewModel)
                          if (Object.hasOwn(store.viewModel, "fromServer")) {
                            store.viewModel.fromServer();
                          }
                          store.modalShow();
                        }
                        if (store.currentMode === CrudMode.delete) {
                          store.delete(store.models()!.at(index).id);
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
                busy={store.isLoading}
              />
            )}
          </div>
        </div>

        <ModalV2
          style={modalStyle}
          isOpen={store.isModalOpen}
          onClose={() => {
            if (store.isSavingEdit) return;
            // @ts-expect-error
            store.viewModel = new instanceModel();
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
