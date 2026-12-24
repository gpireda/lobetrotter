import { Media } from '@lobetrotter/media/domain/model';
import {
  MediaRecord,
  mediaTable,
} from '@lobetrotter/media/infrastructure/db/schema';
import { MediaMapper } from '@lobetrotter/media/infrastructure/mappers';
import { DrizzleMediaRepository } from '@lobetrotter/media/infrastructure/repositories/media.repository';
import { NodePgDatabase } from 'drizzle-orm/node-postgres';

describe('DrizzleMediaRepository', () => {
  const record: MediaRecord = {
    id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    transcript: null,
    createdAt: new Date('2026-12-23T23:21:05.341Z'),
    status: Media.Status.Pending,
    url: null,
    type: Media.Type.Audio,
  };

  function createRepository(returningRows: unknown[]) {
    const returning = jest.fn().mockResolvedValue(returningRows);
    const values = jest.fn().mockReturnValue({ returning });
    const insert = jest.fn().mockReturnValue({ values });
    const dbClient = { insert } as unknown as NodePgDatabase;

    return {
      repository: new DrizzleMediaRepository(dbClient),
      insert,
      values,
      returning,
    } as const;
  }

  it('inserts the persistence record and returns domain media', async () => {
    const { repository, insert, values, returning } = createRepository([
      record,
    ]);
    const media = Media.create();

    const result = await repository.create(media);

    expect(insert).toHaveBeenCalledTimes(1);
    expect(insert).toHaveBeenCalledWith(mediaTable);
    expect(values).toHaveBeenCalledWith(MediaMapper.toPersistence(media));
    expect(returning).toHaveBeenCalledTimes(1);
    expect(returning).toHaveBeenCalledWith();
    expect(result.snapshot()).toStrictEqual({
      id: record.id,
      transcript: undefined,
      createdAt: record.createdAt,
      url: undefined,
      status: record.status,
      type: record.type,
    });
  });

  it('throws when insert returns no records', async () => {
    const { repository } = createRepository([]);

    await expect(repository.create(Media.create())).rejects.toThrow(
      'Media insert returned no record',
    );
  });
});
