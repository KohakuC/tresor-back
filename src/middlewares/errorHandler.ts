import { STATUS_CODES } from "node:http";
import type { NextFunction, Request, Response } from "express";

// Lit le code HTTP porté par l'erreur (ex. 400 pour un JSON mal formé), sinon 500.
function getHttpStatus(err: unknown): number {
  if (typeof err === "object" && err !== null && "status" in err && typeof err.status === "number") {
    return err.status;
  }
  return 500;
}

// Express reconnaît un gestionnaire d'erreurs à ses 4 paramètres : (err, req, res, next).
export function errorHandler(err: unknown, req: Request, res: Response, next: NextFunction): void {
  // Si la réponse a déjà commencé à partir, on laisse Express fermer la connexion.
  if (res.headersSent) {
    next(err);
    return;
  }

  const status = getHttpStatus(err);
  if (status >= 500) {
    console.error(err); // la vraie cause reste dans les logs du serveur
  }
  res.status(status).json({ error: STATUS_CODES[status] ?? "Error" });
}
