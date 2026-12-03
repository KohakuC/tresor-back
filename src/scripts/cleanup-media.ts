// Command: npm run media:cleanup (in Docker: docker compose exec back npm run media:cleanup)
import { closeDatabase, connectDatabase } from "../config/database.ts";
import { cleanupOrphanedImages } from "../services/media-cleanup.service.ts";

try {
  await connectDatabase();
  const count = await cleanupOrphanedImages();
  console.log(`Removed ${count} orphaned image(s).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await closeDatabase();
}
