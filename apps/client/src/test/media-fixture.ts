import { Media, MediaStatus, MediaType } from "@/models/media";

export function mediaFixture(overrides: Partial<Media> = {}): Media {
  return {
    id: "media-1",
    status: MediaStatus.PENDING_SYNC,
    type: MediaType.AUDIO,
    title: "Voice memo",
    tags: [],
    timestamp: new Date("2026-12-25T12:00:00.000Z"),
    ...overrides,
  };
}
