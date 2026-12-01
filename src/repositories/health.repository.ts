import { DatabaseConnection } from "../config/database.ts";

// Envoie un "ping" à MongoDB.
// Si la base ne répond pas, une erreur est levée : c'est le service qui décide quoi en faire.
export async function pingDatabase(): Promise<void> {
  const db = await DatabaseConnection.getInstance().getDb();
  await db.command({ ping: 1 });
}
