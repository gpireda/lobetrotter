import { Media } from '@lobetrotter/media/domain/model';
import {
  MediaRecord,
  NewMediaRecord,
} from '@lobetrotter/media/infrastructure/db/schema';

export class MediaMapper {
  static toPersistence(media: Media): NewMediaRecord {
    return media.snapshot();
  }

  static toDomainList(records: MediaRecord[]): Media[] {
    const entities = [];

    for (const record of records) {
      entities.push(MediaMapper.toDomain(record));
    }

    return entities;
  }

  static toDomain(record: MediaRecord): Media {
    return Media.reconstitute({
      ...record,
      transcript: record.transcript ?? undefined,
      url: record.url ?? undefined,
    });
  }
}
