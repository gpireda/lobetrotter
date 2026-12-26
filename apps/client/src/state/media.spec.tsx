import { insertMedia } from "@/services/media-store";
import { MediaContextValue, MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import { act, renderHook } from "@testing-library/react-native";
import { PropsWithChildren, RefObject } from "react";

jest.mock("@/services/media-store", () => ({
  insertMedia: jest.fn(async () => undefined),
}));

describe("MediaProvider", () => {
  let result: RefObject<MediaContextValue>;

  beforeEach(async () => {
    jest.mocked(insertMedia).mockReset();
    jest.mocked(insertMedia).mockResolvedValue(undefined);
    const rendered = await renderHook(() => useMedia(), { wrapper });
    result = rendered.result;
  });

  it("starts empty and loaded", async () => {
    expect(result.current.media).toEqual([]);
    expect(result.current.isLoaded).toEqual(true);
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
