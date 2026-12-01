import type { Request, Response } from "express";
import { checkHealth } from "../services/health.service.ts";

// GET /health : 200 si tout va bien, 503 si MongoDB ne répond pas.
export async function getHealth(req: Request, res: Response): Promise<void> {
  const health = await checkHealth();
  const httpCode = health.status === "ok" ? 200 : 503;
  res.status(httpCode).json(health);
}
