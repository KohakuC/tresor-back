import { pingDatabase } from "../repositories/health.repository.ts";

// Shape of the /health response.
export interface HealthStatus {
  status: "ok" | "error";
  mongo: "connected" | "disconnected";
}

// Checks that the application can reach MongoDB.
export async function checkHealth(): Promise<HealthStatus> {
  try {
    await pingDatabase();
    return { status: "ok", mongo: "connected" };
  } catch (err) {
    console.error(err);
    return { status: "error", mongo: "disconnected" };
  }
}
