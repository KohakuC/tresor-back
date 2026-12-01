import { pingDatabase } from "../repositories/health.repository.ts";

// Forme de la réponse de /health (identique à aujourd'hui).
export interface HealthStatus {
  status: "ok" | "error";
  mongo: "connected" | "disconnected";
}

// Vérifie que l'application peut joindre MongoDB.
export async function checkHealth(): Promise<HealthStatus> {
  try {
    await pingDatabase();
    return { status: "ok", mongo: "connected" };
  } catch (err) {
    console.error(err);
    return { status: "error", mongo: "disconnected" };
  }
}
