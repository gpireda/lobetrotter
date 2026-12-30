import { Media } from '@lobetrotter/media/domain/model/media';
import { MediaRepository } from '@lobetrotter/media/domain/repositories';
import { Injectable, NotFoundException } from '@nestjs/common';
import { MediaMapper } from '@lobetrotter/media/infrastructure/mappers';
import { InjectDrizzle } from '@nestjs/drizzle';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';
import {
  mediaTable,
  relations,
} from '@lobetrotter/media/infrastructure/db/schema';
import { eq } from 'drizzle-orm';

@Injectable()
export class DrizzleMediaRepository implements MediaRepository {
  constructor(
    @InjectDrizzle()
    private readonly dbClient: NodePgDatabase<typeof relations>,
  ) {}

  async findAll(): Promise<Media[]> {
    const records = await this.dbClient.query.mediaTable.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return MediaMapper.toDomainList(records);
  }

  async create(media: Media): Promise<Media> {
    const record = MediaMapper.toPersistence(media);

    const [storedRecord] = await this.dbClient
      .insert(mediaTable)
      .values(record)
      .returning();

    if (!storedRecord) throw new Error('Media insert returned no record');

    return MediaMapper.toDomain(storedRecord);
  }

  async findById(id: string): Promise<Media> {
    const record = await this.dbClient.query.mediaTable.findFirst({
      where: { id },
    });

    if (!record) throw new NotFoundException(`Media not found: ${id}`);

    return MediaMapper.toDomain(record);
  }
  async save(media: Media): Promise<Media> {
    const { id } = media.snapshot();
    const record = MediaMapper.toPersistence(media);

    const [storedRecord] = await this.dbClient
      .update(mediaTable)
      .set(record)
      .where(eq(mediaTable.id, id))
      .returning();

    if (!storedRecord)
      throw new Error(`Media update returned no record: ${id}`);

    return MediaMapper.toDomain(storedRecord);
  }
}
