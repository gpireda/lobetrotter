import { MediaStatus } from "@/models/media";

describe("MediaStatus", () => {
  it("Keeps API and local pending status distinct", () => {
    expect(MediaStatus.PENDING).toBe("PENDING");
    expect(MediaStatus.PENDING_SYNC).toBe("PENDING_SYNC");
  });
});
