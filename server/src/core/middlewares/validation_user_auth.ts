import { RequestHandler } from "express";
import jwt from "jsonwebtoken";

export const validationMiddleware = (
  req: any,
  res: any,
  jwtSecret: string
): boolean => {
  if (req.headers["authorization"] === undefined) {
    res.status(400).json("need authorization");
    return false;
  }

  if (typeof req.headers["authorization"] === "string") {
    // @ts-ignore
    return jwt.verify(
      req.headers["authorization"].replaceAll("Bearer ", ""),
      jwtSecret,
      (err: any, user: any) => {
        if (err) {
          res.status(400).json("need authorization");
          return;
        }
        req.user = user;
        return true;
      }
    );
  } else {
    res.status(400).json("need authorization");
    return false;
  }
  return false;
};

export const validationMiddlewareNotResponse = (
  req: any,
  res: any,
  jwtSecret: string
): boolean => {
  if (req.headers["authorization"] === undefined) {
    return false;
  }

  if (typeof req.headers["authorization"] === "string") {
    // @ts-ignore
    return jwt.verify(
      req.headers["authorization"].replaceAll("Bearer ", ""),
      jwtSecret,
      (err: any, user: any) => {
        return true;
      }
    );
  } else {
    return false;
  }
};
