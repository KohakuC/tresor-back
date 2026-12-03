import { STATUS_CODES } from "node:http";
import type { NextFunction, Request, Response } from "express";
import {
  AppError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ServiceUnavailableError,
  UnauthorizedError,
  ValidationError,
} from "../errors/app-errors.ts";

// Single place where business exceptions become HTTP status codes.
const statusByError = new Map<Function, number>([
  [ValidationError, 400],
  [UnauthorizedError, 401],
  [ForbiddenError, 403],
  [NotFoundError, 404],
  [ConflictError, 409],
  [ServiceUnavailableError, 503],
]);

// Reads the HTTP status carried by the error (e.g. 400 for malformed JSON), otherwise 500.
function getHttpStatus(err: unknown): number {
  if (typeof err === "object" && err !== null && "status" in err && typeof err.status === "number") {
    return err.status;
  }
  return 500;
}

// Express recognizes an error handler by its 4 parameters: (err, req, res, next).
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  // If the response has already started, let Express close the connection.
  if (res.headersSent) {
    next(err);
    return;
  }

  // A business exception carries a user-facing message: send it as is.
  if (err instanceof AppError) {
    const status = statusByError.get(err.constructor) ?? 500;
    if (status >= 500) {
      console.error(err);
    }
    res.status(status).json({ error: err.message });
    return;
  }

  // Any other error stays generic so no internal detail is exposed.
  const status = getHttpStatus(err);
  if (status >= 500) {
    console.error(err); // the real cause stays in the server logs
  }
  res.status(status).json({ error: STATUS_CODES[status] ?? "Error" });
}
