import { Media } from '@lobetrotter/media/domain/model/media';
import { MediaRepository } from '@lobetrotter/media/domain/repositories';
import { Injectable } from '@nestjs/common';
import { MediaMapper } from '@lobetrotter/media/infrastructure/mappers';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import { mediaTable } from '@lobetrotter/media/infrastructure/db/schema';

@Injectable()
export class DrizzleMediaRepository implements MediaRepository {
  constructor(@InjectDrizzle() private readonly dbClient: NodePgDatabase) {}
  async create(media: Media): Promise<Media> {
    const record = MediaMapper.toPersistence(media);

    const [entity] = await this.dbClient
      .insert(mediaTable)
      .values(record)
      .returning();

    if (!entity) throw new Error('Media insert returned no record');

    return MediaMapper.toDomain(entity);
  }
}
