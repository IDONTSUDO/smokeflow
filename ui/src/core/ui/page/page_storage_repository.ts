import { Result } from "../../helper/result";
import type { IUser } from "../../model/user";
import { AuthorizationLocalStorageRepository } from "../../repository/authorization_local_storage_repository";

export class PageStorageRepository extends AuthorizationLocalStorageRepository {
  getUser = () =>
    this._getItem<string>("user").map((user) => Result.ok(JSON.parse(user) as IUser));
}
