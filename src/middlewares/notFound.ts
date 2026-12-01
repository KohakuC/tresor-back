import type { Request, Response } from "express";

// Placé après toutes les routes : si on arrive ici, aucune route n'a répondu.
export function notFound(req: Request, res: Response): void {
  res.status(404).json({ error: "Not found", path: req.originalUrl });
}
