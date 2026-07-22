import type { MongoClient as MongoClientType } from "mongodb";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { MongoClient } = require("mongodb") as {
  MongoClient: typeof MongoClientType;
};

let client: MongoClientType | null = null;
let clientPromise: Promise<MongoClientType>;

async function connect(): Promise<MongoClientType> {
  if (client) return client;

  // Read + validate at connect time (not module load) so importing this file
  // during `next build` doesn't crash when MONGODB_URI is absent.
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not defined");
  }

  client = new MongoClient(uri);
  clientPromise = client.connect();
  return clientPromise;
}

export async function getClient(): Promise<MongoClientType> {
  return connect();
}

export async function getDb(dbName = "techsphere") {
  const c = await getClient();
  return c.db(dbName);
}
