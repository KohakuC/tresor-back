import { ObjectId } from "mongodb";

// Single conversion point between ids exposed by the API (hex strings,
// like Better Auth's session.user.id) and the ObjectIds stored in MongoDB.
// Returns null if the string is not a valid ObjectId (e.g. an id received in a URL).
export function toObjectId(id: string): ObjectId | null {
  return /^[0-9a-f]{24}$/i.test(id) ? new ObjectId(id) : null;
}
