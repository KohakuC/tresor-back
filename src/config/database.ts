import { MongoClient, type Db } from "mongodb";
import { env } from "./env.ts";

const client = new MongoClient(env.MONGODB_URI);
// Without an argument, db() uses the database named in the URI (/tresor).
const db = client.db();
let connected = false;

export async function connectDatabase(): Promise<Db> {
  if (!connected) {
    await client.connect();
    await db.command({ ping: 1 });
    connected = true;
  }

  return db;
}

export function getDatabase(): Db {
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (connected) {
    await client.close();
    connected = false;
  }
}
