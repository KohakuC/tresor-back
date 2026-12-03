import type { ObjectId } from "mongodb";

// Shape stored in the media collection (see init-db.js).
export type MediaDocument = {
  _id: ObjectId;
  storageKey: string;
  contentType: string;
  size: number;
  alt: string;
  ownerId: ObjectId;
  createdAt: Date;
};

// Shape used by services and returned by the API: ids as strings.
export type Media = {
  id: string;
  storageKey: string;
  contentType: string;
  size: number;
  alt: string;
  ownerId: string;
  createdAt: Date;
};

export type NewMedia = Omit<Media, "id" | "createdAt">;
