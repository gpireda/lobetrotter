import { Media } from "@/models/media";
import { openDatabaseAsync, SQLiteDatabase } from "expo-sqlite";

export type MediaRow = {
  id: string;
  remote_id: string | null;
  status: string;
  title: string;
  timestamp: string;
  type: string;
  duration: string | null;
  meta: string | null;
  tags: string | null;
  uri: string | null;
};

let databasePromise: Promise<SQLiteDatabase> | null = null;

export function getDatabase(): Promise<SQLiteDatabase> {
  if (!databasePromise) {
    databasePromise = openDatabaseAsync("media.db").then(async (db) => {
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS media (
          id TEXT PRIMARY KEY NOT NULL,
          remote_id TEXT,
          status TEXT NOT NULL,
          title TEXT NOT NULL,
          timestamp TEXT NOT NULL,
          type TEXT NOT NULL,
          duration TEXT,
          meta TEXT,
          tags TEXT NOT NULL,
          uri TEXT
        );
      `);

      return db;
    });
  }

  return databasePromise;
}

export async function insertMedia(item: Media) {
  if (!item.uri) throw new Error("Cannot store media without a file URI.");

  const db = await getDatabase();

  await db.runAsync(
    `INSERT OR REPLACE INTO media
      (
        id,
        remote_id,
        status,
        title,
        timestamp,
        type,
        duration,
        meta,
        tags,
        uri
      )
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    item.id,
    item.remoteId ?? null,
    item.status,
    item.title,
    item.timestamp.toISOString(),
    item.type,
    item.duration ?? null,
    item.meta ?? null,
    JSON.stringify(item.tags),
    item.uri,
  );
}
