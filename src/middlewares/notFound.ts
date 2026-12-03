import type { Request, Response } from "express";

// Placed after all routes: if we get here, no route has responded.
export function notFound(req: Request, res: Response): void {
  res.status(404).json({ error: "Not found", path: req.originalUrl });
}
