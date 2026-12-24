import { Media } from '@lobetrotter/media/domain/model';
import { z } from 'zod';

export const createMediaResponseSchema = z.strictObject({
  id: z.uuid(),
  status: z.enum(Media.Status),
  type: z.enum(Media.Type),
  createdAt: z.iso.datetime(),
});

export type CreateMediaResponseDto = z.infer<typeof createMediaResponseSchema>;
