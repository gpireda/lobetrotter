import { MediaContextValue, MediaProvider, useMedia } from "@/state/media";
import { mediaFixture } from "@/test/media-fixture";
import { act, renderHook } from "@testing-library/react-native";
import { PropsWithChildren, RefObject } from "react";

describe("MediaProvider", () => {
  let result: RefObject<MediaContextValue>;

  beforeEach(async () => {
    const rendered = await renderHook(() => useMedia(), { wrapper });
    result = rendered.result;
  });

  it("starts empty and loaded", async () => {
    expect(result.current.media).toEqual([]);
    expect(result.current.isLoaded).toEqual(true);
  });

  it("prepends a new item", async () => {
    const first = mediaFixture({ id: "a", title: "First" });
    const second = mediaFixture({ id: "b", title: "Second" });

    await act(async () => await result.current.addMedia(first));
    await act(async () => await result.current.addMedia(second));

    expect(result.current.media.map((item) => item.id)).toEqual(["b", "a"]);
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
