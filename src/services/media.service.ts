import { randomUUID } from "node:crypto";
import { env } from "../config/env.ts";
import { ConflictError, NotFoundError, ValidationError } from "../errors/app-errors.ts";
import { findMediaById, insertMedia } from "../repositories/media.repository.ts";
import { createReadUrl, createUploadUrl, objectExists } from "../repositories/storage.repository.ts";
import type { Media } from "../types/media.ts";

const allowedTypes = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
} as const;

type AllowedContentType = keyof typeof allowedTypes;

function isAllowedContentType(value: unknown): value is AllowedContentType {
  return typeof value === "string" && value in allowedTypes;
}

function assertValidSize(size: unknown): asserts size is number {
  if (typeof size !== "number" || !Number.isInteger(size) || size <= 0 || size > env.MEDIA_MAX_SIZE_BYTES) {
    throw new ValidationError(`La taille maximale est de ${env.MEDIA_MAX_SIZE_BYTES} octets.`);
  }
}

// Step 1 of the upload: checks type and size, then returns a presigned PUT URL.
export async function getUploadDetails(input: { contentType: unknown; size: unknown }) {
  if (!isAllowedContentType(input.contentType)) {
    throw new ValidationError("Format non accepté : PNG, JPG ou WebP uniquement.");
  }
  assertValidSize(input.size);

  // The key is generated here: the file name sent by the browser is never used.
  const key = `images/${randomUUID()}.${allowedTypes[input.contentType]}`;
  const uploadUrl = await createUploadUrl(key, input.contentType);

  return { uploadUrl, key, expiresIn: env.S3_UPLOAD_URL_EXPIRES_IN };
}

// Step 3 of the upload: checks the file exists in the bucket, then saves its metadata.
export async function registerImage(input: {
  key: unknown;
  contentType: unknown;
  size: unknown;
  alt: unknown;
  ownerId: string;
}): Promise<Media> {
  if (typeof input.key !== "string" || !/^images\/[0-9a-f-]+\.(png|jpg|webp)$/i.test(input.key)) {
    throw new ValidationError("La clé du fichier est invalide.");
  }
  if (!isAllowedContentType(input.contentType)) {
    throw new ValidationError("Format non accepté : PNG, JPG ou WebP uniquement.");
  }
  assertValidSize(input.size);

  const alt = typeof input.alt === "string" ? input.alt.trim() : "";
  if (alt.length === 0 || alt.length > 255) {
    throw new ValidationError("Le texte alternatif doit contenir entre 1 et 255 caractères.");
  }

  if (!(await objectExists(input.key))) {
    throw new ValidationError("Le fichier n’existe pas dans le stockage.");
  }

  try {
    return await insertMedia({
      storageKey: input.key,
      contentType: input.contentType,
      size: input.size,
      alt,
      ownerId: input.ownerId,
    });
  } catch (error) {
    // 11000 = MongoDB duplicate key (unique index on storageKey).
    if ((error as { code?: number }).code === 11000) {
      throw new ConflictError("Cette image est déjà enregistrée.");
    }
    throw error;
  }
}

// Returns a temporary read URL for an image.
export async function getImageUrl(id: string): Promise<string> {
  const media = await findMediaById(id);
  if (!media) {
    throw new NotFoundError("Image introuvable.");
  }

  return createReadUrl(media.storageKey);
}
