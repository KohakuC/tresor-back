import { ObjectId, type Collection } from "mongodb";
import { getDatabase } from "../config/database.ts";
import type { Media, MediaDocument, NewMedia } from "../types/media.ts";
import { toObjectId } from "./object-id.ts";

// Indexes and validator for this collection are defined in init-db.js.
const collection = (): Collection<MediaDocument> => getDatabase().collection("media");

function toMedia(document: MediaDocument): Media {
  return {
    id: document._id.toHexString(),
    storageKey: document.storageKey,
    contentType: document.contentType,
    size: document.size,
    alt: document.alt,
    ownerId: document.ownerId.toHexString(),
    createdAt: document.createdAt,
  };
}

export async function insertMedia(input: NewMedia): Promise<Media> {
  const ownerId = toObjectId(input.ownerId);
  if (!ownerId) {
    // The id comes from the Better Auth session: if it is invalid, it is a bug.
    throw new Error(`Invalid ownerId: ${input.ownerId}`);
  }

  const document: MediaDocument = {
    _id: new ObjectId(),
    storageKey: input.storageKey,
    contentType: input.contentType,
    size: input.size,
    alt: input.alt,
    ownerId,
    createdAt: new Date(),
  };
  await collection().insertOne(document);
  return toMedia(document);
}

export async function findMediaById(id: string): Promise<Media | null> {
  const _id = toObjectId(id);
  if (!_id) {
    return null;
  }

  const document = await collection().findOne({ _id });
  return document ? toMedia(document) : null;
}

export async function findRegisteredStorageKeys(): Promise<Set<string>> {
  const keys = await collection().distinct("storageKey");
  return new Set(keys.filter((key): key is string => typeof key === "string"));
}
