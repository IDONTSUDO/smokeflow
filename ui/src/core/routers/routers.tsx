import { createBrowserRouter } from "react-router-dom";
import { publicRouters } from "./public_routers";
import type { JSX } from "react";
import { privateRouters } from "./private_routers";

export interface IRouter {
  path: string;
  element: JSX.Element | undefined | JSX.Element[];
}

export const router = createBrowserRouter([...publicRouters, ...privateRouters]);
