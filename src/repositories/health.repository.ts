import { getDatabase } from "../config/database.ts";

// Sends a "ping" to MongoDB.
// If the database does not respond, an error is thrown: the service decides what to do with it.
export async function pingDatabase(): Promise<void> {
  await getDatabase().command({ ping: 1 });
}
