import type { Request, Response } from "express";
import { getSession } from "../services/auth.service.ts";

// GET /api/me : renvoie la session de l'utilisateur connecté, ou null.
export async function getMe(req: Request, res: Response): Promise<void> {
  const session = await getSession(req.headers);
  res.json(session);
}
