import app from "./app.ts";
import { closeDatabase, connectDatabase } from "./config/database.ts";
import { env } from "./config/env.ts";

await connectDatabase();

const server = app.listen(env.PORT, () => {
  console.log(`Backend started on http://localhost:${env.PORT}`);
});

async function shutdown(signal: string): Promise<void> {
  console.log(`${signal} received. Shutting down...`);
  server.close(async () => {
    await closeDatabase();
    process.exit(0);
  });
}

process.on("SIGINT", () => void shutdown("SIGINT"));
process.on("SIGTERM", () => void shutdown("SIGTERM"));
