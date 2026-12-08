import type { NavigateFunction } from "react-router-dom";
import { Result } from "../helper/result";
import { UiBaseError } from "../model/ui_base_error";
import { message } from "antd";
import { plainToInstance, type ClassConstructor } from "class-transformer";
import { CrudHttpRepository, HttpError } from "../repository/http_repository";
import { ValidationModel } from "../model/validation_model";
import type { IPagination } from "../model/pagination";
import { LocalStorageRepository } from "../repository/local_storage_repository";

export type CoreError = HttpError | Error;

export interface Drawer {
  name: string;
  status: boolean;
}

interface IMessage {
  successMessage?: string;
  errorMessage?: string;
}
export class ModalStore {
  isModalOpen: boolean = false;
  modalShow = () => {
    this.isModalOpen = true;
  };

  modalClickOk = () => {
    this.isModalOpen = false;
  };

  modalCancel = () => {
    this.isModalOpen = false;
  };
}
export abstract class UiLoader extends ModalStore {
  isLoading = false;
  async httpHelper<T>(callBack: Promise<Result<any, T>>) {
    this.isLoading = true;

    const result = await callBack;
    if (result.isFailure()) {
      this.isLoading = false;
      this.errorHandingStrategy(result.error);
      return result.forward();
    }

    this.isLoading = false;
    return result;
  }
  abstract errorHandingStrategy: (error?: any) => void;
  error?: string;
  mapOk = async <T>(
    property: string,
    callBack: Promise<Result<any, T>>
  ) => {
    return (await this.httpHelper(callBack)).fold((el) => {
      // @ts-ignore
      this[property] = el;
    }, (err) => {
      // console.log(JSON.stringify(err));
      this.error = JSON.stringify(err);
      this.errorHandingStrategy(err);
    });
  };
  messageHttp = async <T>(
    callBack: Promise<Result<CoreError, T>>,
    report?: IMessage
  ) => {
    return (await this.httpHelper(callBack)).fold(
      (_s) => {
        if (report && report.successMessage)
          message.success(report.successMessage);
      },
      (_e) => {
        if (report && report.errorMessage) message.error(report.errorMessage);
      }
    );
  };
}
export class SimpleErrorState extends UiLoader {
  errorHandingStrategy = () => {
    this.isError = true;
  };
  isError = false;
}

export abstract class UiErrorState<T> extends UiLoader {
  errorHandingStrategy = (error: T) => {
    console.log(error);
  };
  abstract init(navigate?: NavigateFunction): Promise<any>;
  dispose() { }
  errors: UiBaseError[] = [];
}

export abstract class DrawerState<E> extends UiErrorState<E> {
  titleDrawer: string = "";
  drawers: Drawer[];
  constructor(drawerEnum: Object) {
    super();
    this.drawers = Object.entries(drawerEnum).map((k, _) => {
      return {
        name: k.at(1) ?? "",
        status: false,
      };
    });
  }
  editDrawer(drawerName: string, status: boolean): void {
    this.titleDrawer = drawerName;
    this.drawers = this.drawers.map((el) => {
      if (el.name === drawerName) {
        el.status = status;
      }
      return el;
    });
  }
}
export abstract class UiDrawerFormState<V, E> extends DrawerState<E> {
  abstract viewModel: V;
  updateForm(value: Partial<V>) {
    //@ts-ignore
    this.viewModel = Object.assign(this.viewModel, value);
  }
  loadDependency = (viewModel: V) => {
    this.viewModel = viewModel;
  };
  loadClassInstance = (instance: ClassConstructor<V>, viewModel: V) => {
    this.viewModel = plainToInstance(instance, viewModel);
  };
}

export abstract class NavigateState extends UiErrorState<any> {
  navigate?: NavigateFunction;

  async init(navigate?: NavigateFunction): Promise<any> {
    this.navigate = navigate;
  }
}

export abstract class FormState<V> extends UiErrorState<any> {
  abstract viewModel: V;
  navigate?: NavigateFunction;
  updateFormCallback = () => { };
  updateForm(value: Partial<V>) {
    console.log(value);
    //@ts-ignore
    this.viewModel = Object.assign(this.viewModel, value);
    this.updateFormCallback();
  }
  loadDependency = (viewModel: V | undefined) => {
    if (viewModel) this.viewModel = viewModel;
  };
  loadClassInstance = (instance: ClassConstructor<V>, viewModel: V) => {
    this.viewModel = plainToInstance(instance, viewModel);
  };
  isModalOpen: boolean = false;
  modalShow = () => {
    this.isModalOpen = true;
  };

  modalClickOk = () => {
    this.isModalOpen = false;
  };

  modalCancel = () => {
    // this.viewModel = 
    this.isModalOpen = false;
  };
  async init(navigate?: NavigateFunction): Promise<any> {
    this.navigate = navigate;
  }
}

export enum CrudMode {
  delete,
  edit,
  create,
}

class CrudFormLocalStorage extends LocalStorageRepository { }

export abstract class CrudFormStore<
  V extends ValidationModel,
  R extends CrudHttpRepository<V>
> extends FormState<V> {
  currentMode: CrudMode | undefined = undefined;
  isSavingEdit = false;
  editError = "";
  crudFormLocalStorage = new CrudFormLocalStorage();
  feature?: string;
  page: IPagination<V> | undefined = undefined;
  abstract repository: R;
  searchByField?: string;
  searchValue?: string;
  setMode = (mode: CrudMode) => {
    if (mode === this.currentMode) {
      this.currentMode = undefined;
      return;
    }

    this.currentMode = mode;
  };

  selectPage = async (page: number) => {
    if (!this.page || this.isLoading || !Number.isInteger(page)
      || page < 1 || page > this.page.totalPages || page === this.page.currentPage) return;
    await this.mapOk("page", this.repository.getPage(page));
  };
  models = (): V[] | undefined => this.page?.data;
  async init(navigation?: NavigateFunction): Promise<any> {
    // this.crudFormLocalStorage.
    await this.mapOk("page", this.read());
    // console.log(this.page);
    super.init(navigation);

  }

  create = (model: V) => this.repository.addModel(model);
  delete = async (id: number) => {
    const currentPage = this.page?.currentPage ?? 1;
    await this.repository.deleteModel(id);
    await this.mapOk("page", this.read());
    if (this.page && currentPage > Math.max(1, this.page.totalPages)) {
      await this.mapOk("page", this.repository.getPage(Math.max(1, this.page.totalPages)));
    }
  };
  update = (model: V) => this.repository.edit(model);
  read = () => this.repository.getPage(this.page?.currentPage ?? 1);
  editable = (model: V) => {
    this.loadDependency(model);
    this.modalShow();
  };
  async initCrud() {

    await this.mapOk("page", this.read());
  }
  new = async () => {
    (await this.viewModel.validMessage()).map(async () => {
      await this.create(this.viewModel);
      await this.mapOk("page", this.read());
      this.modalCancel();
    });
  };
  createOrUpdate = async () => {
    if (this.currentMode === CrudMode.edit) {
      if (this.isSavingEdit) return;
      this.isSavingEdit = true;
      this.editError = "";
      try {
        const result = await this.update(this.viewModel);
        if (result.isFailure()) {
          this.editError = "Не удалось сохранить изменения. Проверьте данные и повторите попытку.";
          return;
        }
        await this.mapOk("page", this.read());
        this.modalCancel();
      } finally {
        this.isSavingEdit = false;
      }
    } else {
      this.new();
    }
  };
  async saveModalButton() {
    await (
      await this.update(this.viewModel)
    ).map(() => {
      this.modalCancel();
      this.initCrud();
    });
  }
  findBy = (text: string): void => {
    this.searchValue = text;
  };
  onClickFindButton = async (): Promise<void> => {
    if (this.searchValue !== undefined && !this.searchValue.trim()) {
      await this.mapOk("page", this.repository.getPage(1));
      return;
    }
    if (this.searchByField === undefined) {
      message.error("Выберите поле по которому искать");
      return;
    }
    if (this.searchValue === undefined) {
      message.error("Введите текст для поиска");
      return;
    }
    (
      await this.repository.findModel(this.searchByField, this.searchValue)
    ).fold(
      (data) => {
        this.page = { data, totalCount: data.length, totalPages: data.length ? 1 : 0, currentPage: 1 };
      },
      (_) => {
        message.error("Ошибка поиска");
      }
    );
  };
}

