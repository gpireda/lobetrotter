import { z } from 'zod';

export const mediaStatus = {
  Pending: 'PENDING',
  Done: 'DONE',
  Error: 'ERROR',
} as const;

export const mediaType = {
  Audio: 'AUDIO',
} as const;

export const mediaUpload = {
  field: 'file',
  maxBytes: 25 * 1024 * 1024,
  mimes: ['audio/x-m4a', 'audio/mp4', 'video/mp4'],
} as const;

export const createMediaTitleSchema = z
  .string()
  .trim()
  .min(1, 'Title is required');

export const createMediaResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(mediaStatus),
  type: z.enum(mediaType),
  createdAt: z.iso.datetime(),
  title: createMediaTitleSchema,
  stored: z.boolean(),
});

export const getMediaResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(mediaStatus),
  type: z.enum(mediaType),
  createdAt: z.iso.datetime(),
  title: createMediaTitleSchema,
  stored: z.boolean(),
});

export const getMediaListResponseSchema = z.array(getMediaResponseSchema);

export type CreateMediaResponseDto = z.infer<typeof createMediaResponseSchema>;
export type GetMediaResponseDto = z.infer<typeof getMediaResponseSchema>;
export type GetMediaListResponseDto = z.infer<
  typeof getMediaListResponseSchema
>;
export type MediaUploadMime = (typeof mediaUpload.mimes)[number];
