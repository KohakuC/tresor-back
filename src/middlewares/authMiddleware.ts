import type { NextFunction, Request, Response } from "express";
import { UnauthorizedError } from "../errors/app-errors.ts";
import { getAuthSession } from "../services/auth.service.ts";
import type { CurrentUser } from "../types/auth.ts";

// Protects a route: 401 without a valid session, otherwise stores the session in res.locals.auth.
// No try/catch needed: Express 5 forwards async errors to errorHandler.
export async function authMiddleware(req: Request, res: Response, next: NextFunction): Promise<void> {
  const session = await getAuthSession(req.headers);
  if (!session) {
    throw new UnauthorizedError("Vous devez être connecté.");
  }

  res.locals.auth = session;
  next();
}

// Returns the logged-in user in a controller placed after authMiddleware.
export function getCurrentUser(res: Response): CurrentUser {
  if (!res.locals.auth) {
    // The route was declared without authMiddleware: this is a bug, not a user error.
    throw new Error("getCurrentUser() called on a route without authMiddleware");
  }

  return res.locals.auth.user;
}
