import { MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import { useMediaList } from "@/view-models/use-media-list";
import { act, renderHook } from "@testing-library/react-native";
import { PropsWithChildren } from "react";

jest.mock("@/services/media-store", () => ({
  insertMedia: jest.fn(async () => undefined),
}));

describe("useMediaList", () => {
  it("is empty after the provider mounts", async () => {
    const { result } = await renderHook(() => useMediaList(), { wrapper });

    expect(result.current.isLoaded).toBe(true);
    expect(result.current.isEmpty).toBe(true);
    expect(result.current.media).toEqual([]);
  });

  it("is not empty after addMedia", async () => {
    const { result } = await renderHook(
      () => ({
        list: useMediaList(),
        media: useMedia(),
      }),
      { wrapper },
    );

    await act(
      async () =>
        await result.current.media.addMedia(
          mediaFixture({ uri: "file://documents/audio/1.m4a" }),
        ),
    );

    expect(result.current.list.isEmpty).toBe(false);
    expect(result.current.list.media).toHaveLength(1);
  });
});

function wrapper({ children }: PropsWithChildren) {
  return <MediaProvider>{children}</MediaProvider>;
}
