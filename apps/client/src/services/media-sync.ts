import { Media, mediaFromRemote, MediaStatus } from "@/models/media";
import {
  fetchMediaById,
  fetchMediaList,
  postMedia,
} from "@/services/media-api";
import {
  attachRemoteId,
  deleteMedia,
  loadPendingMedia,
} from "@/services/media-store";

const STORAGE_CHECK_INTERVALS_MS = [2000, 3000, 5000];

const defaultSleep = (ms: number) =>
  new Promise<void>((resolve) => setTimeout(resolve, ms));

type AttachedMedia = Media & { remoteId: string };

export function createMediaSync(
  sleep: (ms: number) => Promise<void> = defaultSleep,
) {
  const uploads = new Map<string, Promise<void>>();
  let refreshSeq = 0;
  let cleanupInFlight: Promise<void> | null = null;
  let cleanupRequested = false;

  function upload(item: Media): Promise<void> {
    if (
      !item.uri ||
      item.status !== MediaStatus.PENDING_SYNC ||
      item.remoteId ||
      uploads.has(item.id)
    ) {
      return uploads.get(item.id) ?? Promise.resolve();
    }

    const task = (async () => {
      let remoteId: string;

      try {
        const created = await postMedia(item);
        remoteId = created.id;
        console.log(created);
      } catch (cause) {
        console.log(cause);
        uploads.delete(item.id);
        logError("Could not upload media.", cause);
        return;
      }

      try {
        await attachRemoteId(item.id, remoteId);
      } catch (cause) {
        logError("Could not record remote media id", cause);
      }
    })();

    uploads.set(item.id, task);
    return task;
  }

  async function syncPending(shouldContinue: () => boolean): Promise<boolean> {
    let pendingLocal: Media[];

    try {
      pendingLocal = await loadPendingMedia();
    } catch (cause) {
      logError("Could not load pending media.", cause);
      return false;
    }

    for (const item of pendingLocal) {
      if (!shouldContinue()) return false;
      await upload(item);
    }

    return true;
  }

  async function fetchFeed(): Promise<Media[] | null> {
    const seq = ++refreshSeq;

    let remote: Media[];
    try {
      const remoteMediaList = await fetchMediaList();
      remote = remoteMediaList.map(mediaFromRemote);
    } catch (cause) {
      logError("Could not load remote media.", cause);
      return null;
    }

    let pendingLocal: Media[];
    try {
      pendingLocal = await loadPendingMedia();
    } catch (cause) {
      logError("Could not load pending media.", cause);
      return null;
    }

    if (seq !== refreshSeq) return null;

    const local = pendingLocal.filter(
      (item) => isUnsyncedLocal(item) && !uploads.has(item.id),
    );
    return mergeFeed(remote, local);
  }

  function confirmStoredUploads(shouldContinue: () => boolean): Promise<void> {
    if (cleanupInFlight) {
      cleanupRequested = true;
      return cleanupInFlight;
    }

    const performCleanup = async function () {
      do {
        cleanupRequested = false;
        await runStorageCleanup(shouldContinue);
      } while (cleanupRequested && shouldContinue());
    };

    cleanupInFlight = performCleanup().finally(() => {
      cleanupInFlight = null;
    });

    return cleanupInFlight;
  }

  async function runStorageCleanup(
    shouldContinue: () => boolean,
  ): Promise<void> {
    for (
      let attempt = 0;
      attempt <= STORAGE_CHECK_INTERVALS_MS.length;
      attempt++
    ) {
      if (!shouldContinue()) return;

      if (attempt > 0) {
        await sleep(STORAGE_CHECK_INTERVALS_MS[attempt - 1]);
        if (!shouldContinue()) return;
      }

      let local: Media[];
      try {
        local = await loadPendingMedia();
      } catch (cause) {
        logError("Could not load pending media.", cause);
        return;
      }

      const awaiting = local.filter(hasRemoteId);

      if (awaiting.length <= 0) return;

      const results = await Promise.all(awaiting.map(cleanupOneIfStored));

      if (results.every(Boolean)) return;
    }

    async function cleanupOneIfStored(
      attachedMedia: AttachedMedia,
    ): Promise<boolean> {
      let stored: boolean;

      try {
        const remoteMedia = await fetchMediaById(attachedMedia.remoteId);
        stored = remoteMedia.stored === true;
      } catch (cause) {
        logError("Could not confirm stored media.", cause);
        return false;
      }

      if (!stored) return false;

      try {
        await deleteMedia(attachedMedia);
        return true;
      } catch (cause) {
        logError("Could not discard uploaded media in outbox.", cause);
        return false;
      }
    }
  }

  return { upload, syncPending, fetchFeed, confirmStoredUploads };
}

function hasRemoteId(item: Media): item is AttachedMedia {
  return Boolean(item.remoteId);
}

function isUnsyncedLocal(item: Media) {
  return item.status === MediaStatus.PENDING_SYNC && !item.remoteId;
}

function mergeFeed(remote: Media[], pendingLocal: Media[]): Media[] {
  const remoteIds = new Set(remote.map((m) => m.remoteId ?? m.id));
  return [...pendingLocal.filter((m) => !remoteIds.has(m.id)), ...remote];
}

function logError(message: string, cause: unknown) {
  console.error(new Error(message, { cause }));
}
