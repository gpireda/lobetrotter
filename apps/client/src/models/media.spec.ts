import { mediaFromRemote, MediaStatus, mediaTitle } from "@/models/media";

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

describe("mediaFromRemote", () => {
  it("maps the API dto to a remote Media item without a local uri", () => {
    const item = mediaFromRemote({
      id: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
      status: "PENDING",
      type: "AUDIO",
      title: "Synced memo",
      createdAt: "2026-12-25T12:00:00.000Z",
      stored: true,
    });

    expect(item).toEqual({
      id: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
      remoteId: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
      status: MediaStatus.PENDING,
      tags: [],
      timestamp: new Date("2026-12-25T12:00:00.000Z"),
      title: "Synced memo",
      type: "AUDIO",
    });

    expect(item.uri).toBeUndefined();
  });
});
