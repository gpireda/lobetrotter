import { MediaStatus, MediaType } from '@/models/media';
import {
  attachRemoteId,
  deleteMedia,
  getDatabase,
  insertMedia,
  loadPendingMedia,
} from '@/services/media-store';
import { mediaFixture } from '@/test/media-fixture';
import { Directory, File, Paths } from 'expo-file-system';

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

jest.mock('expo-sqlite', () => {
  const { DatabaseSync } = jest.requireActual<{
    DatabaseSync: new (path: string) => SqliteDatabase;
  }>('node:sqlite');

  const mockSqlite = new DatabaseSync(':memory:');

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

describe('media-store', () => {
  beforeEach(async () => {
    clearMediaDirectories();
    const db = await getDatabase();
    await db.runAsync('DELETE FROM media');
  });

  it('rejects media without a uri', async () => {
    await expect(insertMedia(mediaFixture({ uri: undefined }))).rejects.toThrow(
      'Cannot store media without a file URI.',
    );
  });

  it('stores a pending-sync row without transcription', async () => {
    const item = mediaFixture({
      uri: 'file://documents/audio/1.m4a',
      duration: '00:02',
      meta: 'Saved locally',
      tags: ['standup'],
      transcription: 'should stay out of sqlite',
    });

    const stored = await insertMedia(item);

    expect(stored).toEqual({
      id: 'media-1',
      duration: '00:02',
      meta: 'Saved locally',
      remoteId: undefined,
      status: MediaStatus.PENDING_SYNC,
      tags: ['standup'],
      timestamp: new Date('2026-12-25T12:00:00.000Z'),
      title: 'Voice memo',
      type: MediaType.AUDIO,
      uri: 'file://documents/audio/1.m4a',
    });
    expect(stored).not.toHaveProperty('transcription');
  });

  it('replaces an existing id', async () => {
    await insertMedia(
      mediaFixture({
        uri: 'file://documents/audio/1.m4a',
        title: 'First',
      }),
    );
    const stored = await insertMedia(
      mediaFixture({
        uri: 'file://documents/audio/2.m4a',
        title: 'Second',
      }),
    );

    expect(stored).toEqual({
      id: 'media-1',
      duration: undefined,
      meta: undefined,
      remoteId: undefined,
      status: MediaStatus.PENDING_SYNC,
      tags: [],
      timestamp: new Date('2026-12-25T12:00:00.000Z'),
      title: 'Second',
      type: MediaType.AUDIO,
      uri: 'file://documents/audio/2.m4a',
    });
  });

  it('loads pending-sync files newest first', async () => {
    const older = seedAudio('1.m4a');
    const newer = seedAudio('2.m4a');

    await insertMedia(
      mediaFixture({
        id: 'old',
        title: 'Old',
        timestamp: new Date('2026-12-25T12:00:00.000Z'),
        duration: '00:02',
        uri: older.uri,
      }),
    );

    await insertMedia(
      mediaFixture({
        id: 'new',
        title: 'New',
        timestamp: new Date('2026-12-25T13:00:00.000Z'),
        duration: '00:03',
        remoteId: 'api-1',
        uri: newer.uri,
      }),
    );

    const items = await loadPendingMedia();
    expect(items.map((item) => item.id)).toEqual(['new', 'old']);
    expect(items[0]?.remoteId).toBe('api-1');
    expect(items[0]).not.toHaveProperty('remote_id');
  });

  it('skips done, error, pending, and missing files', async () => {
    const done = seedAudio('done.m4a');
    const error = seedAudio('error.m4a');
    const pending = seedAudio('pending.m4a');

    await insertMedia(
      mediaFixture({
        id: 'done',
        status: MediaStatus.DONE,
        uri: done.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: 'error',
        status: MediaStatus.ERROR,
        uri: error.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: 'pending',
        status: MediaStatus.PENDING,
        uri: pending.uri,
      }),
    );
    await insertMedia(
      mediaFixture({
        id: 'missing',
        uri: 'file://documents/audio/missing.m4a',
      }),
    );

    await expect(loadPendingMedia()).resolves.toEqual([]);
  });

  it('backfills an orphan audio file as pending-sync', async () => {
    const orphan = seedAudio('1798310634221.m4a');

    const items = await loadPendingMedia();

    expect(items).toEqual([
      expect.objectContaining({
        id: 'audio-1798310634221',
        status: MediaStatus.PENDING_SYNC,
        title: 'Voice memo',
        uri: orphan.uri,
      }),
    ]);
  });

  it('falls back to empty tags when stored tags are invalid', async () => {
    const file = seedAudio('4.m4a');
    await insertMedia(
      mediaFixture({
        id: 'bad-tags',
        uri: file.uri,
      }),
    );

    const db = await getDatabase();
    await db.runAsync(
      'UPDATE media SET tags = ? WHERE id = ?',
      'not-json',
      'bad-tags',
    );

    const items = await loadPendingMedia();
    expect(items[0]?.tags).toEqual([]);
  });

  it('deletes the row and file so it is not backfilled', async () => {
    const file = seedAudio('1.m4a');
    const item = mediaFixture({ uri: file.uri });
    await insertMedia(item);

    await deleteMedia(item);

    expect(file.exists).toBe(false);
    expect(await loadPendingMedia()).toEqual([]);
  });

  it('attachRemoteId records remote_id while keeping row, status, uri, and file', async () => {
    const first = seedAudio('1.m4a');
    const second = seedAudio('2.m4a');

    await insertMedia(mediaFixture({ id: 'local-1', uri: first.uri }));
    await insertMedia(mediaFixture({ id: 'local-2', uri: second.uri }));

    await attachRemoteId('local-1', '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67');

    const pending = await loadPendingMedia();
    const attached = pending.find((media) => media.id === 'local-1');
    const untouched = pending.find((media) => media.id === 'local-2');

    expect(attached).toMatchObject({
      id: 'local-1',
      remoteId: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      status: MediaStatus.PENDING_SYNC,
      uri: first.uri,
    });
    expect(untouched?.remoteId).toBeUndefined();
    expect(first.exists).toBe(true);

    await deleteMedia(mediaFixture({ id: 'local-1', uri: first.uri }));

    expect(first.exists).toBe(false);

    const updatedPending = await loadPendingMedia();
    const updatedPendingIds = updatedPending.map((media) => media.id);

    expect(updatedPendingIds).toEqual(['local-2']);
  });

  it('attachRemoteId does not re-import a retained file via backfillOrphanAudio', async () => {
    const file = seedAudio('5.m4a');
    await insertMedia(mediaFixture({ id: 'local-5', uri: file.uri }));

    await attachRemoteId('local-5', '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67');

    const pending = await loadPendingMedia();

    expect(pending).toHaveLength(1);
    expect(pending[0]).toMatchObject({
      id: 'local-5',
      remoteId: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    });
  });
});

function clearMediaDirectories() {
  for (const name of ['audio', 'voice-memos'] as const) {
    const directory = new Directory(Paths.document, name);

    if (directory.exists) directory.delete();
  }
}

function seedAudio(name: string, folder = 'audio'): File {
  const directory = new Directory(Paths.document, folder);
  directory.create({ intermediates: true, idempotent: true });
  const file = new File(directory, name);
  file.writeSync('memo-bytes');
  return file;
}
