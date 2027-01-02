import type { GetMediaResponseDto } from '@lobetrotter/api-schema';
import { Media, MediaStatus, MediaType } from '@/models/media';
import {
  fetchMediaById,
  fetchMediaList,
  postMedia,
} from '@/services/media-api';
import {
  attachRemoteId,
  deleteMedia,
  loadPendingMedia,
} from '@/services/media-store';
import { createMediaSync } from '@/services/media-sync';

jest.mock('@/services/media-api', () => ({
  fetchMedia: jest.fn(),
  fetchMediaById: jest.fn(),
  fetchMediaList: jest.fn(async () => []),
  postMedia: jest.fn(),
}));

jest.mock('@/services/media-store', () => ({
  attachRemoteId: jest.fn(async () => undefined),
  deleteMedia: jest.fn(async () => undefined),
  loadPendingMedia: jest.fn(async () => []),
}));

let sleep: jest.MockedFunction<(ms: number) => Promise<void>>;
let sync: ReturnType<typeof createMediaSync>;

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);

  sleep = jest.fn(async (_ms: number) => {});

  jest
    .mocked(fetchMediaById)
    .mockReset()
    .mockResolvedValue(remoteDto('unused'));
  jest.mocked(fetchMediaList).mockReset().mockResolvedValue([]);
  jest.mocked(postMedia).mockReset().mockImplementation(postOk);
  jest.mocked(attachRemoteId).mockReset().mockResolvedValue(undefined);
  jest.mocked(deleteMedia).mockReset().mockResolvedValue(undefined);
  jest.mocked(loadPendingMedia).mockReset().mockResolvedValue([]);

  sync = createMediaSync(sleep);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('createMediaSync - upload', () => {
  it('posts PENDING_SYNC items and attaches remoteId without deleting local row or file', async () => {
    const item = localItem('a');

    await sync.upload(item);

    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(postMedia).toHaveBeenCalledWith(item);
    expect(attachRemoteId).toHaveBeenCalledWith('a', 'srv-a');
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('skips items without uri, non-PENDING_SYNC items, or items with remoteId', async () => {
    await Promise.all([
      sync.upload(localItem('no-uri', { uri: undefined })),
      sync.upload(localItem('done', { status: MediaStatus.DONE })),
      sync.upload(localItem('error', { status: MediaStatus.ERROR })),
      sync.upload(localItem('attached', { remoteId: 'srv-attached' })),
    ]);

    expect(postMedia).not.toHaveBeenCalled();
    expect(attachRemoteId).not.toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('dedupes concurrent uploads of the same item into one POST', async () => {
    const item = localItem('a');
    let resolvePost!: (value: Awaited<ReturnType<typeof postOk>>) => void;
    jest.mocked(postMedia).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        }),
    );

    const first = sync.upload(item);
    const second = sync.upload(item);

    expect(second).toBe(first);
    resolvePost(await postOk(item));
    await Promise.all([first, second]);

    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(attachRemoteId).toHaveBeenCalledTimes(1);
  });

  it('does not re-POST an item that already uploaded this session', async () => {
    const item = localItem('a');

    await sync.upload(item);
    await sync.upload(item);

    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(attachRemoteId).toHaveBeenCalledTimes(1);
  });

  it('keeps local file on POST failure, logs, and allows a later retry', async () => {
    const item = localItem('a');
    jest
      .mocked(postMedia)
      .mockRejectedValueOnce(new Error('network down'))
      .mockImplementationOnce(postOk);

    await sync.upload(item);

    expect(attachRemoteId).not.toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not upload media.' }),
    );

    await sync.upload(item);

    expect(postMedia).toHaveBeenCalledTimes(2);
    expect(attachRemoteId).toHaveBeenCalledTimes(1);
  });

  it('M1: concurrent upload callers both resolve undefined when POST rejects, and retry works', async () => {
    const item = localItem('a');
    let rejectPost!: (reason: Error) => void;
    jest.mocked(postMedia).mockImplementationOnce(
      () =>
        new Promise((_resolve, reject) => {
          rejectPost = reject;
        }),
    );

    const first = sync.upload(item);
    const second = sync.upload(item);

    expect(second).toBe(first);
    rejectPost(new Error('network down'));

    await expect(Promise.all([first, second])).resolves.toEqual([
      undefined,
      undefined,
    ]);
    expect(attachRemoteId).not.toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();

    await sync.upload(item);
    expect(postMedia).toHaveBeenCalledTimes(2);
    expect(attachRemoteId).toHaveBeenCalledWith('a', 'srv-a');
  });

  it('M2: direct upload() and syncPending() on the same sync instance dedupe into one POST', async () => {
    const item = localItem('a');
    let resolvePost!: (value: Awaited<ReturnType<typeof postOk>>) => void;
    jest.mocked(postMedia).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        }),
    );
    jest.mocked(loadPendingMedia).mockResolvedValue([item]);

    const direct = sync.upload(item);
    const viaSyncPending = sync.syncPending(() => true);

    resolvePost(await postOk(item));
    await Promise.all([direct, viaSyncPending]);

    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(attachRemoteId).toHaveBeenCalledTimes(1);
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('on attachRemoteId failure keeps local file, keeps upload lock, and avoids duplicate feed card', async () => {
    const item = localItem('a');
    jest
      .mocked(attachRemoteId)
      .mockRejectedValueOnce(new Error('sqlite locked'));

    await sync.upload(item);
    await sync.upload(item);

    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      new Error('Could not record remote media id'),
    );

    jest.mocked(loadPendingMedia).mockResolvedValue([item]);
    jest.mocked(fetchMediaList).mockResolvedValue([remoteDto('srv-a')]);

    const feed = await sync.fetchFeed();

    expect(feed?.map((m) => m.id)).toEqual(['srv-a']);
  });
});

describe('createMediaSync - syncPending', () => {
  it('uploads pending rows in order, skips remoteId rows, and never deletes files directly', async () => {
    const b = localItem('b');
    const a = localItem('a');
    const attached = localItem('attached', { remoteId: 'srv-attached' });
    jest.mocked(loadPendingMedia).mockResolvedValue([b, a, attached]);

    await expect(sync.syncPending(() => true)).resolves.toBe(true);

    expect(jest.mocked(postMedia).mock.calls.map(([m]) => m.id)).toEqual([
      'b',
      'a',
    ]);
    expect(attachRemoteId).toHaveBeenCalledTimes(2);
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it("H3: one item's POST failure does not block or delete other pending items in the same pass", async () => {
    const bad = localItem('bad');
    const good = localItem('good');
    jest.mocked(loadPendingMedia).mockResolvedValue([bad, good]);
    jest
      .mocked(postMedia)
      .mockRejectedValueOnce(new Error('server 500 on bad'))
      .mockImplementationOnce(postOk);

    await expect(sync.syncPending(() => true)).resolves.toBe(true);

    expect(postMedia).toHaveBeenCalledTimes(2);
    expect(attachRemoteId).toHaveBeenCalledTimes(1);
    expect(attachRemoteId).toHaveBeenCalledWith('good', 'srv-good');
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('returns false and posts nothing when loadPendingMedia fails', async () => {
    jest.mocked(loadPendingMedia).mockRejectedValue(new Error('sqlite down'));

    await expect(sync.syncPending(() => true)).resolves.toBe(false);

    expect(postMedia).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not load pending media.' }),
    );
  });

  it('stops before first upload when shouldContinue is already false', async () => {
    jest.mocked(loadPendingMedia).mockResolvedValue([localItem('a')]);

    await expect(sync.syncPending(() => false)).resolves.toBe(false);

    expect(postMedia).not.toHaveBeenCalled();
  });

  it('stops between items when shouldContinue turns false', async () => {
    jest
      .mocked(loadPendingMedia)
      .mockResolvedValue([localItem('a'), localItem('b')]);
    const shouldContinue = jest
      .fn()
      .mockReturnValueOnce(true)
      .mockReturnValue(false);

    await expect(sync.syncPending(shouldContinue)).resolves.toBe(false);

    expect(postMedia).toHaveBeenCalledTimes(1);
  });
});

describe('createMediaSync - fetchFeed', () => {
  it('merges remote with unsynced local rows only and never deletes anything', async () => {
    jest
      .mocked(loadPendingMedia)
      .mockResolvedValue([
        localItem('local-pending'),
        localItem('srv-same'),
        localItem('done-local', { status: MediaStatus.DONE }),
        localItem('attached-local', { remoteId: 'srv-other' }),
      ]);
    jest
      .mocked(fetchMediaList)
      .mockResolvedValue([remoteDto('srv-same'), remoteDto('srv-other')]);

    const feed = await sync.fetchFeed();

    expect(feed?.map((m) => m.id)).toEqual([
      'local-pending',
      'srv-same',
      'srv-other',
    ]);
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('hides local rows that are mid-upload while POST is in flight', async () => {
    const item = localItem('in-flight');
    let resolvePost!: (value: Awaited<ReturnType<typeof postOk>>) => void;
    jest.mocked(postMedia).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolvePost = resolve;
        }),
    );
    jest.mocked(loadPendingMedia).mockResolvedValue([item]);
    jest.mocked(fetchMediaList).mockResolvedValue([]);

    const uploading = sync.upload(item);
    const feed = await sync.fetchFeed();

    expect(feed).toEqual([]);
    expect(deleteMedia).not.toHaveBeenCalled();

    resolvePost(await postOk(item));
    await uploading;
  });

  it('returns null when fetchMediaList fails and skips reading local pending', async () => {
    jest.mocked(fetchMediaList).mockRejectedValue(new Error('500'));

    expect(await sync.fetchFeed()).toBeNull();
    expect(loadPendingMedia).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not load remote media.' }),
    );
  });

  it('returns null when loadPendingMedia fails during a refresh', async () => {
    jest.mocked(loadPendingMedia).mockRejectedValue(new Error('sqlite down'));

    expect(await sync.fetchFeed()).toBeNull();
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not load pending media.' }),
    );
  });

  it('ignores a stale fetchFeed result when a newer fetchFeed has started', async () => {
    let resolveFirstList!: (dtos: GetMediaResponseDto[]) => void;

    jest
      .mocked(fetchMediaList)
      .mockImplementationOnce(
        () =>
          new Promise((resolve) => {
            resolveFirstList = resolve;
          }),
      )
      .mockImplementationOnce(async () => [remoteDto('newer')]);

    const first = sync.fetchFeed();
    const second = sync.fetchFeed();

    await expect(second).resolves.toEqual([
      expect.objectContaining({ id: 'newer' }),
    ]);

    resolveFirstList([remoteDto('older')]);
    await expect(first).resolves.toBeNull();
  });
});

describe('createMediaSync - confirmStoredUploads', () => {
  it('uses real timer sleep when no sleep function is injected', async () => {
    jest.useFakeTimers();
    try {
      const localSync = createMediaSync();
      seedLiveRows([localItem('a', { remoteId: 'srv-a' })]);
      jest
        .mocked(fetchMediaById)
        .mockResolvedValue(remoteDto('srv-a', { stored: false }));

      const done = localSync.confirmStoredUploads(() => true);
      await jest.advanceTimersByTimeAsync(11000);
      await done;

      expect(fetchMediaById).toHaveBeenCalledTimes(4);
    } finally {
      jest.useRealTimers();
    }
  });

  it('checks immediately without sleeping, deletes only stored === true rows, and ignores rows without remoteId', async () => {
    const attached = localItem('a', { remoteId: 'srv-a' });
    const localOnly = localItem('b');
    const live = seedLiveRows([attached, localOnly]);
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: true }));

    await sync.confirmStoredUploads(() => true);

    expect(fetchMediaById).toHaveBeenCalledTimes(1);
    expect(fetchMediaById).toHaveBeenCalledWith('srv-a');
    expect(deleteMedia).toHaveBeenCalledTimes(1);
    expect(deleteMedia).toHaveBeenCalledWith(attached);
    expect(fetchMediaList).not.toHaveBeenCalled();
    expect(sleep).not.toHaveBeenCalled();
    expect(live).toEqual([localOnly]);
  });

  it('does zero requests and zero sleeps when no local rows await storage', async () => {
    jest.mocked(loadPendingMedia).mockResolvedValue([localItem('local-only')]);

    await sync.confirmStoredUploads(() => true);

    expect(fetchMediaById).not.toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(sleep).not.toHaveBeenCalled();
  });

  it('checks at ~0s, ~2s, ~5s, ~10s while stored stays false, then stops without deleting', async () => {
    const attached = localItem('a', { remoteId: 'srv-a' });
    seedLiveRows([attached]);
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: false }));

    await sync.confirmStoredUploads(() => true);

    expect(fetchMediaById).toHaveBeenCalledTimes(4);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([2000, 3000, 5000]);
    expect(deleteMedia).not.toHaveBeenCalled();
  });

  it('re-checks only still-pending rows and stops early once the last one is stored', async () => {
    const a = localItem('a', { remoteId: 'srv-a' });
    const b = localItem('b', { remoteId: 'srv-b' });
    const live = seedLiveRows([a, b]);
    const callsByRemote: Record<string, number> = {};

    jest.mocked(fetchMediaById).mockImplementation(async (remoteId: string) => {
      callsByRemote[remoteId] = (callsByRemote[remoteId] ?? 0) + 1;
      const stored = remoteId === 'srv-a' || callsByRemote[remoteId] >= 3;
      return remoteDto(remoteId, { stored });
    });

    await sync.confirmStoredUploads(() => true);

    expect(callsByRemote).toEqual({ 'srv-a': 1, 'srv-b': 3 });
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([2000, 3000]);
    expect(deleteMedia).toHaveBeenCalledTimes(2);
    expect(live).toEqual([]);
  });

  it('never deletes local files when fetchMedia fails (404, network, or invalid schema)', async () => {
    const a = localItem('a', { remoteId: 'srv-a' });
    const b = localItem('b', { remoteId: 'srv-b' });
    const live = seedLiveRows([a, b]);

    jest
      .mocked(fetchMediaById)
      .mockRejectedValueOnce(new Error('Failed to fetch media with status 404'))
      .mockRejectedValueOnce(new Error('Media returned an invalid response'))
      .mockRejectedValue(new Error('Network request failed'));

    await sync.confirmStoredUploads(() => true);

    expect(deleteMedia).not.toHaveBeenCalled();
    expect(live).toEqual([a, b]);
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not confirm stored media.' }),
    );
  });

  it('keeps local file when deleteMedia fails and retries after re-verifying stored', async () => {
    const item = localItem('a', { remoteId: 'srv-a' });
    const live = seedLiveRows([item]);
    let failuresLeft = 1;

    jest.mocked(deleteMedia).mockImplementation(async (target) => {
      if (failuresLeft > 0) {
        failuresLeft -= 1;
        throw new Error('sqlite busy');
      }
      const index = live.findIndex((row) => row.id === target.id);
      if (index !== -1) live.splice(index, 1);
    });
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: true }));

    await sync.confirmStoredUploads(() => true);

    expect(fetchMediaById).toHaveBeenCalledTimes(2);
    expect(deleteMedia).toHaveBeenCalledTimes(2);
    expect(sleep.mock.calls.map(([ms]) => ms)).toEqual([2000]);
    expect(live).toEqual([]);
    expect(console.error).toHaveBeenCalledWith(
      new Error('Could not discard uploaded media in outbox.'),
    );
  });

  it('never rejects and never deletes when loadPendingMedia fails during cleanup', async () => {
    jest.mocked(loadPendingMedia).mockRejectedValue(new Error('sqlite down'));

    await expect(
      sync.confirmStoredUploads(() => true),
    ).resolves.toBeUndefined();

    expect(fetchMediaById).not.toHaveBeenCalled();
    expect(deleteMedia).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'Could not load pending media.' }),
    );
  });

  it('stops before sleeping at all once shouldContinue turns false after tick 1', async () => {
    seedLiveRows([localItem('a', { remoteId: 'srv-a' })]);
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: false }));
    const shouldContinue = jest
      .fn()
      .mockReturnValueOnce(true)
      .mockReturnValue(false);

    await sync.confirmStoredUploads(shouldContinue);

    expect(fetchMediaById).toHaveBeenCalledTimes(1);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('fires no further requests after going offline during a sleep', async () => {
    let resolveSleep!: () => void;
    const slowSleep = jest.fn(
      () => new Promise<void>((resolve) => (resolveSleep = resolve)),
    );
    const localSync = createMediaSync(slowSleep);
    seedLiveRows([localItem('a', { remoteId: 'srv-a' })]);
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: false }));
    let online = true;

    const running = localSync.confirmStoredUploads(() => online);
    for (let i = 0; i < 20 && slowSleep.mock.calls.length === 0; i++) {
      await Promise.resolve();
    }
    expect(slowSleep).toHaveBeenCalledTimes(1);

    online = false;
    resolveSleep();
    await running;

    expect(fetchMediaById).toHaveBeenCalledTimes(1);
    expect(loadPendingMedia).toHaveBeenCalledTimes(1);
    expect(slowSleep).toHaveBeenCalledTimes(1);
  });

  it('is single-flight while running and starts a fresh loop after finishing', async () => {
    seedLiveRows([localItem('a', { remoteId: 'srv-a' })]);
    jest
      .mocked(fetchMediaById)
      .mockResolvedValue(remoteDto('srv-a', { stored: false }));

    const first = sync.confirmStoredUploads(() => true);
    const second = sync.confirmStoredUploads(() => true);

    expect(second).toBe(first);
    // Pass 1 (4 checks) + queued pass 2 triggered by second call (4 checks).
    await Promise.all([first, second]);
    expect(fetchMediaById).toHaveBeenCalledTimes(8);

    await sync.confirmStoredUploads(() => true);
    expect(fetchMediaById).toHaveBeenCalledTimes(12);
  });

  it('does not lose a re-trigger arriving while the last check is finishing', async () => {
    const a = localItem('a', { remoteId: 'srv-a' });
    const b = localItem('b', { remoteId: 'srv-b' });
    const live = [a];
    const confirmedIds: string[] = [];
    let second: Promise<void> | undefined;

    jest.mocked(loadPendingMedia).mockImplementation(async () => [...live]);
    jest.mocked(fetchMediaById).mockImplementation(async (id: string) => {
      confirmedIds.push(id);
      return remoteDto(id, { stored: true });
    });
    jest.mocked(deleteMedia).mockImplementation(async (item: Media) => {
      const index = live.findIndex((row) => row.id === item.id);
      if (index !== -1) live.splice(index, 1);

      if (item.id === 'a') {
        // New row lands after pass 1's snapshot; trigger fires synchronously
        // while the single-flight handle is still set -> must schedule pass 2.
        live.push(b);
        second = sync.confirmStoredUploads(() => true);
      }
    });

    const first = sync.confirmStoredUploads(() => true);
    await first;
    await second;

    expect(second).toBe(first);
    expect(confirmedIds).toEqual(['srv-a', 'srv-b']);
    expect(live).toEqual([]);
    expect(sleep).not.toHaveBeenCalled();
  });

  it('skips the queued follow-up pass when shouldContinue has become false', async () => {
    const a = localItem('a', { remoteId: 'srv-a' });
    const b = localItem('b', { remoteId: 'srv-b' });
    const live = [a];
    let online = true;

    jest.mocked(loadPendingMedia).mockImplementation(async () => [...live]);
    jest.mocked(fetchMediaById).mockImplementation(async (id: string) => {
      return remoteDto(id, { stored: true });
    });
    jest.mocked(deleteMedia).mockImplementation(async (item: Media) => {
      const index = live.findIndex((row) => row.id === item.id);
      if (index !== -1) live.splice(index, 1);

      if (item.id === 'a') {
        live.push(b);
        online = false;
        void sync.confirmStoredUploads(() => online);
      }
    });

    await sync.confirmStoredUploads(() => online);

    expect(fetchMediaById).toHaveBeenCalledTimes(1);
    expect(live).toEqual([b]);
    expect(sleep).not.toHaveBeenCalled();
  });

  function seedLiveRows(rows: Media[]): Media[] {
    const live = [...rows];
    jest.mocked(loadPendingMedia).mockImplementation(async () => [...live]);
    jest.mocked(deleteMedia).mockImplementation(async (item) => {
      const index = live.findIndex((row) => row.id === item.id);
      if (index !== -1) live.splice(index, 1);
    });
    return live;
  }
});

function localItem(id: string, overrides: Partial<Media> = {}): Media {
  return {
    id,
    status: MediaStatus.PENDING_SYNC,
    type: MediaType.AUDIO,
    title: `Memo ${id}`,
    tags: [],
    timestamp: new Date('2026-12-25T12:00:00.000Z'),
    uri: `file:///documents/audio/${id}.m4a`,
    ...overrides,
  };
}

function remoteDto(
  id: string,
  overrides: Partial<GetMediaResponseDto> = {},
): GetMediaResponseDto {
  return {
    id,
    status: MediaStatus.PENDING,
    type: 'AUDIO',
    title: `Remote ${id}`,
    createdAt: '2026-12-25T12:00:00.000Z',
    stored: true,
    ...overrides,
  };
}

async function postOk(item: Media): Promise<GetMediaResponseDto> {
  return {
    ...remoteDto(`srv-${item.id}`, { stored: false }),
    title: item.title,
  };
}
