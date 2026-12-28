import {
  DEFAULT_MEDIA_TITLE,
  Media,
  MediaStatus,
  MediaType,
} from "@/models/media";
import { Directory, File, Paths } from "expo-file-system";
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

const MEDIA_DIRECTORIES = ["audio"] as const;
const PENDING_META = "Saved locally • Queued in expo-sqlite";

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

export async function insertMedia(item: Media): Promise<Media> {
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

  return readMedia(db, item.id, "Media insert returned no record.");
}

export async function updateMedia(item: Media): Promise<Media> {
  const db = await getDatabase();

  await db.runAsync(
    `UPDATE media
     SET remote_id = ?, status = ?, title = ?, timestamp = ?,
         type = ?, duration = ?, meta = ?, tags = ?, uri = ?
     WHERE id = ?`,
    item.remoteId ?? null,
    item.status,
    item.title,
    item.timestamp.toISOString(),
    item.type,
    item.duration ?? null,
    item.meta ?? null,
    JSON.stringify(item.tags),
    item.uri ?? null,
    item.id,
  );

  return readMedia(db, item.id, "Media update returned no record.");
}

async function readMedia(
  db: SQLiteDatabase,
  id: string,
  missing: string,
): Promise<Media> {
  const row = await db.getFirstAsync<MediaRow>(
    `SELECT id, remote_id, status, title, timestamp, type, duration, meta, tags, uri
     FROM media WHERE id = ?`,
    [id],
  );

  if (!row) throw new Error(missing);

  return mediaFromRow(row);
}

function mediaFromRow(row: MediaRow): Media {
  return {
    id: row.id,
    duration: row.duration ?? undefined,
    meta: row.meta ?? undefined,
    remoteId: row.remote_id ?? undefined,
    status: statusFromRow(row.status),
    tags: tagsFromRow(row.tags),
    timestamp: new Date(row.timestamp),
    title: row.title,
    type: MediaType.AUDIO,
    uri: row.uri ?? undefined,
  };
}

function statusFromRow(status: string): MediaStatus {
  switch (status) {
    case MediaStatus.ERROR:
      return MediaStatus.ERROR;
    case MediaStatus.DONE:
      return MediaStatus.DONE;
    case MediaStatus.PENDING:
      return MediaStatus.PENDING;
    default:
      return MediaStatus.PENDING_SYNC;
  }
}

function tagsFromRow(tags: string | null): string[] {
  if (!tags) return [];

  try {
    const parsed = JSON.parse(tags) as unknown;

    return Array.isArray(parsed)
      ? parsed.filter((tag): tag is string => typeof tag === "string")
      : [];
  } catch {
    return [];
  }
}

export async function loadPendingMedia(): Promise<Media[]> {
  const db = await getDatabase();

  await backfillOrphanAudio();

  const rows = await db.getAllAsync<MediaRow>(
    `SELECT id, remote_id, status, title, timestamp, type, duration, meta, tags, uri
     FROM media
     WHERE status = ? AND uri is NOT NULL
     ORDER BY timestamp DESC`,
    [MediaStatus.PENDING_SYNC],
  );

  return rows
    .filter((row) => row.uri && new File(row.uri).exists)
    .map(mediaFromRow);
}

async function backfillOrphanAudio() {
  const db = await getDatabase();

  const rows = await db.getAllAsync<{ uri: string }>(
    `SELECT uri FROM media WHERE uri IS NOT NULL`,
  );

  const knownUris = new Set(rows.map((row) => row.uri));

  for (const file of listStoredAudioFiles()) {
    if (knownUris.has(file.uri)) continue;

    await insertMedia(mediaFromFile(file));
  }
}
function listStoredAudioFiles() {
  const files: File[] = [];

  for (const name of MEDIA_DIRECTORIES) {
    const directory = new Directory(Paths.document, name);

    if (!directory.exists) continue;

    for (const entry of directory.list()) {
      if (entry instanceof File && entry.extension === ".m4a" && entry.exists) {
        files.push(entry);
      }
    }
  }

  return files;
}

function mediaFromFile(file: File): Media {
  return {
    id: `audio-${file.name.replace(/\.m4a$/i, "")}`,
    status: MediaStatus.PENDING_SYNC,
    title: DEFAULT_MEDIA_TITLE,
    timestamp: timestampFromFile(file),
    type: MediaType.AUDIO,
    tags: [],
    meta: PENDING_META,
    uri: file.uri,
  };
}

function timestampFromFile(file: File) {
  const stamp = Number.parseInt(file.name.replace(/\.m4a$/i, ""), 10);
  return Number.isFinite(stamp) ? new Date(stamp) : new Date();
}
