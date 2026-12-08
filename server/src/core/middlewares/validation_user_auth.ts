import type { Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { Result } from "../helpers/result";

type AuthLocals = { userId: number };

const readBearerUserId = (authorization: string | undefined, secret: string | undefined) => {
  const token = authorization?.trim().match(/^Bearer[ \t]+(\S+)$/i)?.[1];
  if (!token || !secret) return null;

  const payload = Result.safe(() => jwt.verify(token, secret, { algorithms: ["HS256"] })).getOrNull();
  const claim: unknown = payload && typeof payload === "object" ? payload.userId : null;
  const id = typeof claim === "string" && /^[0-9]+$/.test(claim) ? Number(claim) : claim;

  return typeof id === "number" && Number.isInteger(id) && id > 0 && id <= 2147483647 ? id : null;
};

const unauthorized = (res: Response) => {
  res.setHeader("WWW-Authenticate", "Bearer");
  res.status(401).json({ error: "Требуется авторизация." });
};

export const authorizeRequest = (req: Pick<Request, "get">, res: Response, secret: string | undefined): number | null => {
  const userId = readBearerUserId(req.get("authorization"), secret);
  if (userId === null) {
    unauthorized(res);
    return null;
  }
  return userId;
};

export const requireUserAuth: RequestHandler<
  Record<string, string>, unknown, unknown, unknown, AuthLocals
> = (req, res, next) => {
  const userId = authorizeRequest(req, res, process.env.USER_JWT_SECRET);
  if (userId === null) return;
  res.locals.userId = userId;
  next();
};
