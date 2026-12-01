import { MongoClient, type Db } from "mongodb";

export class DatabaseConnection {
  private static instance: DatabaseConnection | null = null;
  private client: MongoClient;
  private db: Db | null = null;

  private constructor() {
    this.client = new MongoClient(process.env.MONGO_URI as string);
  }

  static getInstance(): DatabaseConnection {
    if (!DatabaseConnection.instance) {
      DatabaseConnection.instance = new DatabaseConnection();
    }
    return DatabaseConnection.instance;
  }

  async getDb(): Promise<Db> {
    if (!this.db) {
      await this.client.connect();
      this.db = this.client.db(); // "tresor", pris dans l'URI
    }
    return this.db;
  }
}