import { Media, MediaStatus, MediaType } from '@lobetrotter/media/domain/model';
import { defineRelations } from 'drizzle-orm';
import { pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';

export const mediaType = pgEnum(
  'type',
  Object.values(Media.Type) as [MediaType, ...MediaType[]],
);
export const mediaStatus = pgEnum(
  'status',
  Object.values(Media.Status) as [MediaStatus, ...MediaStatus[]],
);

export const mediaTable = pgTable('media', {
  id: uuid().primaryKey().notNull().defaultRandom(),
  transcript: text(),
  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
  status: mediaStatus().default(Media.Status.Pending).notNull(),
  title: text().notNull().default(Media.defaultTitle),
  url: text(),
  type: mediaType().default(Media.Type.Audio).notNull(),
});

export const relations = defineRelations({ mediaTable });
export type MediaRecord = typeof mediaTable.$inferSelect;
export type NewMediaRecord = typeof mediaTable.$inferInsert;
