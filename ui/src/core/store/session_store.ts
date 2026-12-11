import { makeAutoObservable } from "mobx";
import { AuthorizationLocalStorageRepository } from "../repository/authorization_local_storage_repository";

export const SessionStore = class SessionStore {
  authenticated: boolean;
  error = "";

  constructor(private readonly repository = new AuthorizationLocalStorageRepository()) {
    this.authenticated = repository.isAuth().isSuccess();
    makeAutoObservable<this, "repository">(this, { repository: false }, { autoBind: true });
  }

  init() {
    this.authenticated = this.repository.isAuth().isSuccess();
  }

  logout() {
    this.repository.logout().fold(
      () => { this.authenticated = false; },
      (error) => { this.error = error; },
    );
  }
};
