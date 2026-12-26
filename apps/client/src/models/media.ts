export const MediaStatus = {
  PENDING: "PENDING",
  PENDING_SYNC: "PENDING_SYNC",
  ERROR: "ERROR",
  DONE: "DONE",
} as const;

export type MediaStatus = (typeof MediaStatus)[keyof typeof MediaStatus];

export const MediaType = {
  AUDIO: "AUDIO",
};

export type MediaType = (typeof MediaType)[keyof typeof MediaType];

export type Media = {
  duration?: string;
  id: string;
  meta?: string;
  remoteId?: string;
  status: MediaStatus;
  tags: string[];
  timestamp: Date;
  title: string;
  transcription?: string;
  type: MediaType;

  uri?: string;
};

export const DEFAULT_MEDIA_TITLE = "Voice memo";

export function mediaTitle(title: string) {
  const trimmed = title.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_MEDIA_TITLE;
}
