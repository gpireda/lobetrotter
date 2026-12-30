import type { GetMediaResponseDto } from "@lobetrotter/api-schema";
import { Media, MediaStatus } from "@/models/media";
import { useIsNetworkReliable } from "@/services/connectivity";
import {
  fetchMediaById,
  fetchMediaList,
  postMedia,
} from "@/services/media-api";
import {
  attachRemoteId,
  deleteMedia,
  insertMedia,
  loadPendingMedia,
} from "@/services/media-store";
import { createMediaSync } from "@/services/media-sync";
import { MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { PropsWithChildren } from "react";

jest.mock("@/services/connectivity");
jest.mock("@/services/media-api");
jest.mock("@/services/media-store");
jest.mock("@/services/media-sync");

const mockSync = {
  upload: jest.fn(async (_item: Media) => undefined),
  syncPending: jest.fn(async (_shouldContinue: () => boolean) => true),
  fetchFeed: jest.fn(async (): Promise<Media[] | null> => []),
  confirmStoredUploads: jest.fn(
    async (_shouldContinue: () => boolean) => undefined,
  ),
};

beforeEach(() => {
  jest.spyOn(console, "error").mockImplementation(() => undefined);

  jest.mocked(useIsNetworkReliable).mockReset().mockReturnValue(false);
  jest
    .mocked(insertMedia)
    .mockReset()
    .mockImplementation(async (item) => item);
  jest.mocked(loadPendingMedia).mockReset().mockResolvedValue([]);

  jest.mocked(createMediaSync).mockReset().mockReturnValue(mockSync);
  mockSync.upload.mockReset().mockResolvedValue(undefined);
  mockSync.syncPending.mockReset().mockResolvedValue(true);
  mockSync.fetchFeed.mockReset().mockResolvedValue([]);
  mockSync.confirmStoredUploads.mockReset().mockResolvedValue(undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe("MediaProvider", () => {
  it("creates one media sync instance per mounted provider", async () => {
    const first = await renderMedia();
    await first.unmount();

    await renderMedia();

    expect(createMediaSync).toHaveBeenCalledTimes(2);
  });

  it("exposes loaded local rows from mount without syncing when offline", async () => {
    const local = mediaFixture({ id: "local-1" });
    jest.mocked(loadPendingMedia).mockResolvedValue([local]);

    const { result } = await renderMedia();

    expect(result.current).toMatchObject({ isLoaded: true, media: [local] });
    expect(mockSync.syncPending).not.toHaveBeenCalled();
    expect(mockSync.fetchFeed).not.toHaveBeenCalled();
    expect(mockSync.confirmStoredUploads).not.toHaveBeenCalled();
  });

  it("marks loaded with empty media when the mount load fails", async () => {
    jest.mocked(loadPendingMedia).mockRejectedValue(new Error("sqlite down"));

    const { result } = await renderMedia();

    expect(result.current).toMatchObject({ isLoaded: true, media: [] });
    expect(console.error).toHaveBeenCalledWith(
      expect.objectContaining({ message: "Could not load pending media." }),
    );
  });

  it("keeps items added before the mount load resolves, without duplicating them", async () => {
    const local = mediaFixture({ id: "same-id" });

    let resolveLoad: (items: Media[]) => void = () => undefined;

    jest.mocked(loadPendingMedia).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
    );

    const { result } = await renderMedia({ waitLoaded: false });

    await act(async () => result.current.addMedia(local));
    await act(async () => resolveLoad([local]));
    await waitFor(() => expect(result.current.isLoaded).toBe(true));

    expect(result.current.media).toEqual([local]);
  });

  it("ignores the mount load result after unmount", async () => {
    let resolveLoad: (items: Media[]) => void = () => undefined;

    jest.mocked(loadPendingMedia).mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveLoad = resolve;
        }),
    );

    const { unmount } = await renderMedia({ waitLoaded: false });
    await unmount();

    await act(async () => resolveLoad([mediaFixture()]));

    expect(console.error).not.toHaveBeenCalled();
  });

  it("adds offline items locally without uploading or fetching feed", async () => {
    const item = mediaFixture({ id: "offline-1" });

    const { result } = await renderMedia();

    await act(async () => result.current.addMedia(item));

    expect(insertMedia).toHaveBeenCalledWith(item);
    expect(result.current.media).toEqual([item]);
    expect(mockSync.upload).not.toHaveBeenCalled();
    expect(mockSync.fetchFeed).not.toHaveBeenCalled();
    expect(mockSync.confirmStoredUploads).not.toHaveBeenCalled();
  });

  it("rejects addMedia and does not prepend when insertMedia fails", async () => {
    jest.mocked(insertMedia).mockRejectedValue(new Error("disk full"));

    const { result } = await renderMedia();

    await expect(
      act(async () => result.current.addMedia(mediaFixture())),
    ).rejects.toThrow("disk full");

    expect(result.current.media).toEqual([]);
  });

  it("uploads online adds through sync and applies fetchFeed when non-null", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const item = mediaFixture({ id: "online-1" });
    const remote: Media = mediaFixture({
      id: "srv-online-1",
      remoteId: "srv-online-1",
    });

    mockSync.fetchFeed.mockResolvedValue([remote]);

    const { result } = await renderMedia();
    await act(async () => result.current.addMedia(item));

    expect(mockSync.upload).toHaveBeenCalledWith(item);
    expect(result.current.media).toEqual([remote]);
  });

  it("keeps current media after an online add when fetchFeed returns null", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const item = mediaFixture({ id: "online-keep" });
    mockSync.fetchFeed.mockResolvedValue(null);

    const { result } = await renderMedia();
    await act(async () => result.current.addMedia(item));

    expect(result.current.media).toEqual([item]);
  });

  it("runs syncPending then fetchFeed once loaded and online, and applies the feed", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const remote: Media = mediaFixture({ id: "srv-1", remoteId: "srv-1" });
    mockSync.fetchFeed.mockResolvedValue([remote]);

    const { result } = await renderMedia();
    await waitFor(() => expect(result.current.media).toEqual([remote]));

    expect(mockSync.syncPending).toHaveBeenCalledTimes(1);
    expect(mockSync.fetchFeed).toHaveBeenCalledTimes(1);
  });

  it("offline mount -> reconnect syncs pending, fetches feed, and starts storage confirmation", async () => {
    const local = mediaFixture({ id: "offline-pending" });
    jest.mocked(useIsNetworkReliable).mockReturnValue(false);
    jest.mocked(loadPendingMedia).mockResolvedValue([local]);

    const { result, rerender } = await renderMedia();

    expect(result.current.media).toEqual([local]);
    expect(mockSync.syncPending).not.toHaveBeenCalled();
    expect(mockSync.fetchFeed).not.toHaveBeenCalled();
    expect(mockSync.confirmStoredUploads).not.toHaveBeenCalled();

    jest.mocked(useIsNetworkReliable).mockReturnValue(true);
    await rerender(undefined);

    await waitFor(() => expect(mockSync.fetchFeed).toHaveBeenCalledTimes(1));
    expect(mockSync.syncPending).toHaveBeenCalledTimes(1);
    expect(mockSync.confirmStoredUploads).toHaveBeenCalledTimes(1);
    expect(mockSync.syncPending.mock.invocationCallOrder[0]).toBeLessThan(
      mockSync.fetchFeed.mock.invocationCallOrder[0],
    );
  });

  it("integration - real MediaProvider + real createMediaSync uploads online add and deletes local file only once stored", async () => {
    const actualCreateMediaSync = jest.requireActual<
      typeof import("@/services/media-sync")
    >("@/services/media-sync").createMediaSync as typeof createMediaSync;
    const realSync = actualCreateMediaSync(jest.fn(async () => undefined));
    jest.mocked(createMediaSync).mockReturnValueOnce(realSync);

    const remoteId = "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67";
    const rows: Media[] = [];
    const item = localItem("online-1");

    jest.mocked(useIsNetworkReliable).mockReturnValue(true);
    jest.mocked(insertMedia).mockImplementation(async (item) => {
      rows.push(item);
      return item;
    });
    jest
      .mocked(loadPendingMedia)
      .mockImplementation(async () =>
        rows.filter((r) => r.status === MediaStatus.PENDING_SYNC && r.uri),
      );
    jest.mocked(attachRemoteId).mockImplementation(async (localId, rid) => {
      const row = rows.find((r) => r.id === localId);
      if (row) row.remoteId = rid;
    });
    jest.mocked(deleteMedia).mockImplementation(async (item) => {
      const index = rows.findIndex((r) => r.id === item.id);
      if (index !== -1) rows.splice(index, 1);
    });

    const serverDto: GetMediaResponseDto = {
      id: remoteId,
      status: MediaStatus.PENDING,
      type: "AUDIO",
      title: "Memo online-integration",
      createdAt: "2026-12-25T12:00:00.000Z",
      stored: false,
    };
    jest.mocked(postMedia).mockResolvedValue(serverDto);
    jest
      .mocked(fetchMediaList)
      .mockResolvedValue([{ ...serverDto, stored: true }]);
    jest.mocked(fetchMediaById).mockResolvedValue({
      ...serverDto,
      stored: true,
    });

    const { result } = await renderMedia();
    await act(async () =>
      result.current.addMedia({ ...item, title: "Memo online-integration" }),
    );

    await waitFor(() => expect(deleteMedia).toHaveBeenCalledTimes(1));
    expect(postMedia).toHaveBeenCalledTimes(1);
    expect(attachRemoteId).toHaveBeenCalledWith(expect.any(String), remoteId);
    expect(fetchMediaById).toHaveBeenCalledWith(remoteId);
    expect(
      jest.mocked(fetchMediaById).mock.invocationCallOrder[0],
    ).toBeLessThan(jest.mocked(deleteMedia).mock.invocationCallOrder[0]);
    expect(jest.mocked(deleteMedia).mock.calls[0][0].uri).toBeTruthy();

    expect(rows).toEqual([]);
    expect(result.current.media.map((m) => m.id)).toEqual([remoteId]);
    expect(result.current.media[0].uri).toBeUndefined();
  });

  it("does not fetch feed on reconnect when syncPending returns false", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    mockSync.syncPending.mockResolvedValueOnce(false);

    await renderMedia();
    await waitFor(() => expect(mockSync.syncPending).toHaveBeenCalledTimes(1));

    expect(mockSync.fetchFeed).not.toHaveBeenCalled();
  });

  it("passes a liveness callback to syncPending and skips fetchFeed after disconnect", async () => {
    let resolveSync!: (ok: boolean) => void;

    mockSync.syncPending.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveSync = resolve;
        }),
    );
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const { rerender } = await renderMedia();
    await waitFor(() => expect(mockSync.syncPending).toHaveBeenCalledTimes(1));
    const shouldContinue = mockSync.syncPending.mock.calls[0][0];

    jest.mocked(useIsNetworkReliable).mockReturnValue(false);
    await rerender(undefined);

    expect(shouldContinue()).toBe(false);
    await act(async () => resolveSync(true));
    expect(mockSync.fetchFeed).not.toHaveBeenCalled();
  });

  it("ignores a reconnect fetchFeed that resolves after cleanup", async () => {
    let resolveFeed: (items: Media[]) => void = () => undefined;

    mockSync.fetchFeed.mockImplementationOnce(
      () =>
        new Promise((resolve) => {
          resolveFeed = resolve;
        }),
    );
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);
    const local = mediaFixture({ id: "mount-local" });
    jest.mocked(loadPendingMedia).mockResolvedValue([local]);

    const { result, rerender } = await renderMedia();
    await waitFor(() => expect(mockSync.fetchFeed).toHaveBeenCalledTimes(1));

    jest.mocked(useIsNetworkReliable).mockReturnValue(false);

    await rerender(undefined);
    await act(async () => resolveFeed([mediaFixture({ id: "late-remote" })]));

    expect(result.current.media).toEqual([local]);
  });

  it("triggers confirmStoredUploads after online addMedia and stops liveness on unmount", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const { result, unmount } = await renderMedia();
    mockSync.confirmStoredUploads.mockClear();

    await act(async () =>
      result.current.addMedia(mediaFixture({ id: "online-cleanup" })),
    );

    expect(mockSync.upload).toHaveBeenCalledTimes(1);
    expect(mockSync.confirmStoredUploads).toHaveBeenCalledTimes(1);

    const shouldContinue = mockSync.confirmStoredUploads.mock.calls[0][0];
    expect(shouldContinue()).toBe(true);

    await unmount();

    expect(shouldContinue()).toBe(false);
  });

  it("stops the confirmStoredUploads liveness callback when network drops", async () => {
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    const { rerender } = await renderMedia();
    await waitFor(() =>
      expect(mockSync.confirmStoredUploads).toHaveBeenCalledTimes(1),
    );

    const shouldContinue = mockSync.confirmStoredUploads.mock.calls[0][0];
    expect(shouldContinue()).toBe(true);

    jest.mocked(useIsNetworkReliable).mockReturnValue(false);
    await rerender(undefined);

    expect(shouldContinue()).toBe(false);
  });

  it("ignores a null reconnect fetchFeed result", async () => {
    const local = mediaFixture({ id: "local-only" });

    jest.mocked(loadPendingMedia).mockResolvedValue([local]);
    jest.mocked(useIsNetworkReliable).mockReturnValue(true);

    mockSync.fetchFeed.mockResolvedValue(null);

    const { result } = await renderMedia();
    await waitFor(() => expect(mockSync.fetchFeed).toHaveBeenCalledTimes(1));

    expect(result.current.media).toEqual([local]);
  });
});

describe("useMedia", () => {
  it("throws outside MediaProvider", async () => {
    await expect(renderHook(() => useMedia())).rejects.toThrow(
      "useMedia must be used within MediaProvider.",
    );
  });
});

function wrapper({ children }: PropsWithChildren) {
  return <MediaProvider>{children}</MediaProvider>;
}

async function renderMedia(options?: { waitLoaded?: boolean }) {
  const rendered = await renderHook(() => useMedia(), { wrapper });

  if (options?.waitLoaded !== false) {
    await waitFor(() => expect(rendered.result.current.isLoaded).toBe(true));
  }

  return rendered;
}

function localItem(id: string): Media {
  return mediaFixture({
    id,
    status: MediaStatus.PENDING_SYNC,
    uri: `file:///documents/audio/${id}.m4a`,
  });
}
