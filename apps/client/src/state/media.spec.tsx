import { Media, MediaStatus, MediaType } from "@/models/media";
import { isNetworkReliable } from "@/services/connectivity";
import { postMedia } from "@/services/media-api";
import {
  insertMedia,
  loadPendingMedia,
  updateMedia,
} from "@/services/media-store";
import { MediaContextValue, MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { PropsWithChildren, RefObject } from "react";

jest.mock("@/services/media-store", () => ({
  insertMedia: jest.fn(async (media: Media) => media),
  loadPendingMedia: jest.fn(async () => []),
  updateMedia: jest.fn(async (media: Media) => media),
}));

jest.mock("@/services/connectivity", () => ({
  isNetworkReliable: jest.fn(async () => false),
}));

jest.mock("@/services/media-api", () => ({
  postMedia: jest.fn(),
}));

describe("MediaProvider", () => {
  let result: RefObject<MediaContextValue>;

  beforeEach(async () => {
    jest.mocked(insertMedia).mockReset();
    jest.mocked(insertMedia).mockImplementation(async (media) => media);
    jest.mocked(loadPendingMedia).mockReset();
    jest.mocked(loadPendingMedia).mockResolvedValue([]);
    jest.mocked(updateMedia).mockReset();
    jest.mocked(updateMedia).mockImplementation(async (media) => media);
    jest.mocked(isNetworkReliable).mockReset();
    jest.mocked(isNetworkReliable).mockResolvedValue(false);
    jest.mocked(postMedia).mockReset();

    const rendered = await renderHook(() => useMedia(), { wrapper });
    result = rendered.result;

    await waitFor(() => expect(result.current.isLoaded).toBe(true));
  });

  it("starts empty and loaded", async () => {
    expect(result.current.media).toEqual([]);
    expect(result.current.isLoaded).toEqual(true);
  });

  it("loads pending media on mount", async () => {
    const pending = mediaFixture({
      title: "Loaded audio",
      uri: "file://documents/audio/1.m4a",
    });

    jest.mocked(loadPendingMedia).mockResolvedValue([pending]);

    const rendered = await renderHook(() => useMedia(), { wrapper });
    await waitFor(() => expect(rendered.result.current.isLoaded).toBe(true));

    expect(rendered.result.current.media).toEqual([pending]);
  });

  it("marks loaded when pending load fails", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);
    jest.mocked(loadPendingMedia).mockRejectedValue(new Error("disk"));

    const rendered = await renderHook(() => useMedia(), { wrapper });
    await waitFor(() => {
      expect(rendered.result.current.isLoaded).toBe(true);
    });

    expect(rendered.result.current.media).toEqual([]);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("ignores a pending load that finishes after unmount", async () => {
    let resolvedLoad: (media: Media[]) => void = () => undefined;
    jest.mocked(loadPendingMedia).mockImplementation(
      () =>
        new Promise((resolve) => {
          resolvedLoad = resolve;
        }),
    );

    const rendered = await renderHook(() => useMedia(), { wrapper });
    expect(rendered.result.current.isLoaded).toBe(false);
    await rendered.unmount();

    await act(async () => {
      resolvedLoad([mediaFixture({ uri: "file://documents/audio/1.m4a" })]);
    });
  });

  it("ignores a pending load failure after unmount", async () => {
    let rejectLoad: (cause: Error) => void = () => undefined;
    jest.mocked(loadPendingMedia).mockImplementation(
      () =>
        new Promise((_, reject) => {
          rejectLoad = reject;
        }),
    );
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    const rendered = await renderHook(() => useMedia(), { wrapper });
    await rendered.unmount();

    await act(async () => {
      rejectLoad(new Error("disk"));
    });

    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
  });

  it("prepends a new item", async () => {
    const first = mediaFixture({
      id: "a",
      title: "First",
      uri: "file://documents/audio/a.m4a",
    });
    const second = mediaFixture({
      id: "b",
      title: "Second",
      uri: "file://documents/audio/b.m4a",
    });

    await act(async () => await result.current.addMedia(first));
    await act(async () => await result.current.addMedia(second));

    expect(result.current.media.map((item) => item.id)).toEqual(["b", "a"]);
  });

  it("does not prepend when sqlite write fails", async () => {
    jest.mocked(insertMedia).mockRejectedValueOnce(new Error("disk full"));

    await expect(
      act(async () =>
        result.current.addMedia(
          mediaFixture({ uri: "file://documents/audio/a.m4a" }),
        ),
      ),
    ).rejects.toThrow("disk full");

    expect(result.current.media).toEqual([]);
  });

  it("uploads when the network is reliable", async () => {
    jest.mocked(isNetworkReliable).mockResolvedValue(true);
    jest.mocked(postMedia).mockResolvedValue({
      id: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
      status: MediaStatus.PENDING,
      type: "AUDIO",
      title: "Voice memo",
      createdAt: "2026-12-25T12:00:00.000Z",
    });

    await act(async () =>
      result.current.addMedia(
        mediaFixture({ uri: "file://documents/audio/1.m4a" }),
      ),
    );

    expect(result.current.media[0]).toMatchObject({
      remoteId: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
      status: MediaStatus.PENDING,
      meta: "Uploaded",
    });
  });

  it("leaves pending-sync when upload fails", async () => {
    const consoleError = jest
      .spyOn(console, "error")
      .mockImplementation(() => undefined);

    jest.mocked(isNetworkReliable).mockResolvedValue(true);
    jest.mocked(postMedia).mockRejectedValue(new Error("offline"));

    await act(async () =>
      result.current.addMedia(
        mediaFixture({ uri: "file//documents/audio/1.m4a" }),
      ),
    );

    expect(result.current.media[0].status).toBe(MediaStatus.PENDING_SYNC);
    expect(consoleError).toHaveBeenCalled();
    consoleError.mockRestore();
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
