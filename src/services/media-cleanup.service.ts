import { env } from "../config/env.ts";
import { ForbiddenError, ServiceUnavailableError } from "../errors/app-errors.ts";
import { findRegisteredStorageKeys } from "../repositories/media.repository.ts";
import { deleteObjects, listObjects } from "../repositories/storage.repository.ts";

// Deletes files uploaded to B2 but never registered in MongoDB
// (e.g. the browser was closed between the upload and the confirmation).
// Only files older than MEDIA_ORPHAN_RETENTION_HOURS are deleted.
export async function cleanupOrphanedImages(): Promise<number> {
  if (!env.S3_ENABLED || !env.S3_BUCKET) {
    throw new ServiceUnavailableError("S3_ENABLED=false : aucun bucket à nettoyer.");
  }
  // A local API must never clean the production bucket by mistake.
  if (env.S3_BUCKET.endsWith("-prod") && env.NODE_ENV !== "production") {
    throw new ForbiddenError(`Refus de nettoyer ${env.S3_BUCKET} hors production (NODE_ENV=${env.NODE_ENV}).`);
  }

  const [registeredKeys, storedObjects] = await Promise.all([
    findRegisteredStorageKeys(),
    listObjects("images/"),
  ]);
  const cutoff = Date.now() - env.MEDIA_ORPHAN_RETENTION_HOURS * 60 * 60 * 1000;
  const orphanedKeys = storedObjects
    .filter(
      (object) =>
        object.lastModified &&
        object.lastModified.getTime() < cutoff &&
        !registeredKeys.has(object.key),
    )
    .map((object) => object.key);

  await deleteObjects(orphanedKeys);
  return orphanedKeys.length;
}
