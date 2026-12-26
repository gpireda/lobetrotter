import { MediaStatus, mediaTitle } from "@/models/media";

describe("MediaStatus", () => {
  it("Keeps API and local pending status distinct", () => {
    expect(MediaStatus.PENDING).toBe("PENDING");
    expect(MediaStatus.PENDING_SYNC).toBe("PENDING_SYNC");
  });
});

describe("MediaTitle", () => {
  it("keeps a trimmed title", () => {
    expect(mediaTitle("   Standup   ")).toBe("Standup");
  });

  it("falls back when the title is empty", () => {
    expect(mediaTitle("")).toBe("Voice memo");
    expect(mediaTitle("    ")).toBe("Voice memo");
  });
});
