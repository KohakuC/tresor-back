import type { Request, Response } from "express";
import { checkHealth } from "../services/health.service.ts";

// GET /health: 200 if everything is fine, 503 if MongoDB does not respond.
export async function getHealth(req: Request, res: Response): Promise<void> {
  const health = await checkHealth();
  const httpCode = health.status === "ok" ? 200 : 503;
  res.status(httpCode).json(health);
}
