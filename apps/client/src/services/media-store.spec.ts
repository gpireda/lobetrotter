import { MediaStatus, MediaType } from "@/models/media";
import {
  getDatabase,
  insertMedia,
  loadPendingMedia,
  updateMedia,
} from "@/services/media-store";
import { mediaFixture } from "@/test/media-fixture";
import { Directory, File, Paths } from "expo-file-system";

type SqliteStatement = {
  run: (...params: unknown[]) => {
    changes: number | bigint;
    lastInsertRowid: number | bigint;
  };
  all: (...params: unknown[]) => Record<string, unknown>[];
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
};

type SqliteDatabase = {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
};

jest.mock("expo-sqlite", () => {
  const { DatabaseSync } = require("node:sqlite") as {
    DatabaseSync: new (path: string) => SqliteDatabase;
  };
  const mockSqlite = new DatabaseSync(":memory:");

  function bindParams(params: unknown[]) {
    if (params.length === 1 && Array.isArray(params[0])) {
      return params[0] as unknown[];
    }

    return params;
  }

  return {
    openDatabaseAsync: jest.fn(async () => ({
      execAsync: async (sql: string) => {
        mockSqlite.exec(sql);
      },
      runAsync: async (sql: string, ...params: unknown[]) => {
        const result = mockSqlite.prepare(sql).run(...bindParams(params));

        return {
          lastInsertRowId: Number(result.lastInsertRowid),
          changes: Number(result.changes),
        };
      },
      getFirstAsync: async (sql: string, ...params: unknown[]) => {
        const row = mockSqlite.prepare(sql).get(...bindParams(params));
        return row ? { ...row } : null;
      },
      getAllAsync: async (sql: string, ...params: unknown[]) => {
        return mockSqlite
          .prepare(sql)
          .all(...bindParams(params))
          .map((row) => ({ ...row }));
      },
    })),
  };
});

describe("media-store", () => {
  beforeEach(async () => {
    clearMediaDirectories();
    const db = await getDatabase();
    await db.runAsync("DELETE FROM media");
  });

  it("rejects media without a uri", async () => {
    await expect(insertMedia(mediaFixture({ uri: undefined }))).rejects.toThrow(
      "Cannot store media without a file URI.",
    );
  });

  it("stores a pending-sync row without transcription", async () => {
    const item = mediaFixture({
      uri: "file://documents/audio/1.m4a",
      duration: "00:02",
      meta: "Saved locally",
      tags: ["standup"],
      transcription: "should stay out of sqlite",
    });

    const stored = await insertMedia(item);

    expect(stored).toEqual({
      id: "media-1",
      duration: "00:02",
      meta: "Saved locally",
      remoteId: undefined,
      status: MediaStatus.PENDING_SYNC,
      tags: ["standup"],
      timestamp: new Date("2026-12-25T12:00:00.000Z"),
      title: "Voice memo",
      type: MediaType.AUDIO,
      uri: "file://documents/audio/1.m4a",
    });
    expect(stored).not.toHaveProperty("transcription");
  });

  it("replaces an existing id", async () => {
    await insertMedia(
      mediaFixture({
        uri: "file://documents/audio/1.m4a",
        title: "First",
      }),
    );
    const stored = await insertMedia(
      mediaFixture({
        uri: "file://documents/audio/2.m4a",
        title: "Second",
      }),
    );

    expect(stored).toEqual({
      id: "media-1",
      duration: undefined,
      meta: undefined,
      remoteId: undefined,
      status: MediaStatus.PENDING_SYNC,
      tags: [],
      timestamp: new Date("2026-12-25T12:00:00.000Z"),
      title: "Second",
      type: MediaType.AUDIO,
      uri: "file://documents/audio/2.m4a",
    });
  });

  it("updates a stored row", async () => {
    const file = seedAudio("1.m4a");
    await insertMedia(
      mediaFixture({
        uri: file.uri,
        title: "Sample audio",
      }),
    );

    const stored = await updateMedia(
      mediaFixture({
        uri: file.uri,
        title: "Standup",
        status: MediaStatus.PENDING,
        remoteId: "remote-1",
        meta: "Uploaded",
      }),
    );

    expect(stored).toEqual({
      id: "media-1",
      duration: undefined,
      meta: "Uploaded",
      remoteId: "remote-1",
      status: MediaStatus.PENDING,
      tags: [],
      timestamp: new Date("2026-12-25T12:00:00.000Z"),
      title: "Standup",
      type: MediaType.AUDIO,
      uri: file.uri,
    });
  });

  it("loads pending-sync files newest first", async () => {
    const older = seedAudio("1.m4a");
    const newer = seedAudio("2.m4a");

    await insertMedia(
      mediaFixture({
        id: "old",
        title: "Old",
        timestamp: new Date("2026-12-25T12:00:00.000Z"),
        duration: "00:02",
        uri: older.uri,
      }),
    );

    await insertMedia(
      mediaFixture({
        id: "new",
        title: "New",
        timestamp: new Date("2026-12-25T13:00:00.000Z"),
        duration: "00:03",
        remoteId: "api-1",
        uri: newer.uri,
      }),
    );

    const items = await loadPendingMedia();
    expect(items.map((item) => item.id)).toEqual(["new", "old"]);
    expect(items[0]?.remoteId).toBe("api-1");
    expect(items[0]).not.toHaveProperty("remote_id");
  });

  it("skips done, error, pending, and missing files", async () => {
    const done = seedAudio("done.m4a");
    const error = seedAudio("error.m4a");
    const pending = seedAudio("pending.m4a");

    await insertMedia(
      mediaFixture({
        id: "done",
        status: MediaStatus.DONE,
        uri: done.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: "error",
        status: MediaStatus.ERROR,
        uri: error.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: "pending",
        status: MediaStatus.PENDING,
        uri: pending.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: "missing",
        uri: "file://documents/audio/missing.m4a",
      }),
    );

    await expect(loadPendingMedia()).resolves.toEqual([]);
  });

  it("backfills an orphan audio file as pending-sync", async () => {
    const orphan = seedAudio("1798310634221.m4a");

    const items = await loadPendingMedia();

    expect(items).toEqual([
      expect.objectContaining({
        id: "audio-1798310634221",
        status: MediaStatus.PENDING_SYNC,
        title: "Voice memo",
        uri: orphan.uri,
      }),
    ]);
  });

  it("ignores leftover voice-memos files", async () => {
    seedAudio("3.m4a", "voice-memos");

    await expect(loadPendingMedia()).resolves.toEqual([]);
  });

  it("falls back to empty tags when stored tags are invalid", async () => {
    const file = seedAudio("4.m4a");
    await insertMedia(
      mediaFixture({
        id: "bad-tags",
        uri: file.uri,
      }),
    );

    const db = await getDatabase();
    await db.runAsync(
      "UPDATE media SET tags = ? WHERE id = ?",
      "not-json",
      "bad-tags",
    );

    const items = await loadPendingMedia();
    expect(items[0]?.tags).toEqual([]);
  });
});

function clearMediaDirectories() {
  for (const name of ["audio", "voice-memos"] as const) {
    const directory = new Directory(Paths.document, name);

    if (directory.exists) directory.delete();
  }
}

function seedAudio(name: string, folder = "audio"): File {
  const directory = new Directory(Paths.document, folder);
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, name);
  file.writeSync("memo-bytes");
  return file;
}
