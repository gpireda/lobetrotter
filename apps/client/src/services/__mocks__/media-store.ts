import { Media } from "@/models/media";

export const attachRemoteId = jest.fn(async () => undefined);
export const deleteMedia = jest.fn(async () => undefined);
export const insertMedia = jest.fn(async (media: Media) => media);
export const loadPendingMedia = jest.fn(async () => []);
