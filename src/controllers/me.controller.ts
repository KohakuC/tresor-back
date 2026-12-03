import type { Request, Response } from "express";

// GET /api/me: authMiddleware has already checked and stored the session.
export function getMe(req: Request, res: Response): void {
  res.json(res.locals.auth);
}
