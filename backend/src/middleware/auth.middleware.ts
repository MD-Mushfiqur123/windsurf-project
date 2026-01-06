import type { NextFunction, Request, Response } from "express";
import { AuthError } from "../utils/validator";
import { verifyAccess } from "../services/token.service";

export function authenticateToken(req: Request, _res: Response, next: NextFunction) {
  try {
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new AuthError("Unauthorized");
    }

    const token = header.slice("Bearer ".length).trim();
    const payload = verifyAccess(token);

    req.user = {
      id: payload.sub,
      username: payload.username
    };

    return next();
  } catch (err) {
    return next(new AuthError("Invalid or expired token"));
  }
}
