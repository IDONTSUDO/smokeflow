import {
  AuthorizationScreen,
  AuthorizationScreenPath,
} from "../../features/authorization/authorization_screen";
import type { IRouter } from "./routers";

export const publicRouters: IRouter[] = [
  { path: "/", element: <AuthorizationScreen /> },
  { path: AuthorizationScreenPath, element: <AuthorizationScreen /> },
];
