import { getDatabase, insertMedia, MediaRow } from "@/services/media-store";
import { mediaFixture } from "@/test/media-fixture";

const mockRows = new Map<string, MediaRow>();

const mockExecAsync = jest.fn(async (_sql: string) => undefined);

const mockRunAsync = jest.fn(async (sql: string, ...params: unknown[]) => {
  const match = sql.match(/INSERT OR REPLACE INTO media\s*\(([^)]+)\)/i);

  if (!match) throw new Error(`Unexpected SQL: ${sql}`);

  const columns = match[1].split(",").map((column) => column.trim());
  const row = Object.fromEntries(
    columns.map((column, index) => [column, params[index] ?? null]),
  ) as MediaRow;

  mockRows.set(row.id, row);

  return { lastInsertRowId: 0, changes: 1 };
});

const mockGetFirstAsync = jest.fn(async (_sql: string, id: string) => {
  return mockRows.get(id) ?? null;
});

jest.mock("expo-sqlite", () => ({
  openDatabaseAsync: jest.fn(async () => ({
    execAsync: mockExecAsync,
    runAsync: mockRunAsync,
    getFirstAsync: mockGetFirstAsync,
    getAllAsync: jest.fn(async () => [...mockRows.values()]),
  })),
}));

describe("media-store", () => {
  beforeEach(() => {
    mockRows.clear();
    mockExecAsync.mockClear();
    mockRunAsync.mockClear();
    mockGetFirstAsync.mockClear();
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

    await insertMedia(item);

    const db = await getDatabase();
    const row = await db.getFirstAsync<MediaRow>(
      `SELECT id, remote_id, status, title, timestamp, type, duration, meta, tags, uri
       FROM media WHERE id = ?`,
      item.id,
    );

    expect(row).toEqual({
      id: "media-1",
      remote_id: null,
      status: "PENDING_SYNC",
      title: "Voice memo",
      timestamp: "2026-12-25T12:00:00.000Z",
      type: "AUDIO",
      duration: "00:02",
      meta: "Saved locally",
      tags: '["standup"]',
      uri: "file://documents/audio/1.m4a",
    });

    expect(row).not.toHaveProperty("transcription");
  });

  it("replaces an existing id", async () => {
    await insertMedia(
      mediaFixture({
        uri: "file://documents/audio/1.m4a",
        title: "First",
      }),
    );
    await insertMedia(
      mediaFixture({
        uri: "file://documents/audio/2.m4a",
        title: "Second",
      }),
    );

    const db = await getDatabase();
    const row = await db.getFirstAsync<MediaRow>(
      `SELECT id, remote_id, status, title, timestamp, type, duration, meta, tags, uri
       FROM media WHERE id = ?`,
      "media-1",
    );

    expect(row?.title).toBe("Second");
    expect(row?.uri).toBe("file://documents/audio/2.m4a");
    expect(mockRows.size).toBe(1);
  });
});
