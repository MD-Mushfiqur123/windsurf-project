import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { logger } from "../utils/logger";
import { errorResponse } from "../utils/response";
import { AuthError, ForbiddenError, NotFoundError, ValidationError } from "../utils/validator";

export function errorMiddleware(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  let statusCode = 500;
  let message = "Internal server error";

  if (err instanceof ValidationError) {
    statusCode = err.statusCode;
    message = err.message;
    logger.warn("Validation error", { details: err.details });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof AuthError) {
    statusCode = err.statusCode;
    message = err.message;
    logger.warn("Auth error", { message });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof ForbiddenError) {
    statusCode = err.statusCode;
    message = err.message;
    logger.warn("Forbidden", { message });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof NotFoundError) {
    statusCode = err.statusCode;
    message = err.message;
    logger.warn("Not found", { message });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    statusCode = 400;
    message = "Database error";
    logger.error("Prisma known request error", { code: err.code, meta: err.meta, message: err.message });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof Prisma.PrismaClientValidationError) {
    statusCode = 400;
    message = "Database validation error";
    logger.error("Prisma validation error", { message: err.message });
    return errorResponse(res, message, statusCode);
  }

  if (err instanceof Error) {
    logger.error("Unhandled error", { name: err.name, message: err.message, stack: err.stack });
    return errorResponse(res, message, statusCode);
  }

  logger.error("Unknown error", { err });
  return errorResponse(res, message, statusCode);
}
