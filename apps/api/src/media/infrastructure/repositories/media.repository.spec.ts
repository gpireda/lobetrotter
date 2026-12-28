import { Media } from '@lobetrotter/media/domain/model';
import {
  MediaRecord,
  mediaTable,
  relations,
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
    title: 'Standup',
    url: null,
    type: Media.Type.Audio,
  };

  function createInsertRepository(returningRows: unknown[]) {
    const returning = jest.fn().mockResolvedValue(returningRows);
    const values = jest.fn().mockReturnValue({ returning });
    const insert = jest.fn().mockReturnValue({ values });
    const dbClient = { insert } as unknown as NodePgDatabase<typeof relations>;

    return {
      repository: new DrizzleMediaRepository(dbClient),
      insert,
      values,
      returning,
    } as const;
  }

  function createFindRepository(found: MediaRecord | undefined) {
    const findFirst = jest.fn().mockResolvedValue(found);
    const dbClient = {
      query: { mediaTable: { findFirst } },
    } as unknown as NodePgDatabase<typeof relations>;

    return {
      repository: new DrizzleMediaRepository(dbClient),
      findFirst,
    } as const;
  }

  function createFindAllRepository(found: MediaRecord[]) {
    const findMany = jest.fn().mockResolvedValue(found);
    const dbClient = {
      query: { mediaTable: { findMany } },
    } as unknown as NodePgDatabase<typeof relations>;

    return {
      repository: new DrizzleMediaRepository(dbClient),
      findMany,
    } as const;
  }

  function createSaveRepository(returningRows: unknown[]) {
    const returning = jest.fn().mockResolvedValue(returningRows);
    const where = jest.fn().mockReturnValue({ returning });
    const set = jest.fn().mockReturnValue({ where });
    const update = jest.fn().mockReturnValue({ set });
    const dbClient = { update } as unknown as NodePgDatabase<typeof relations>;

    return {
      repository: new DrizzleMediaRepository(dbClient),
      update,
      set,
      where,
      returning,
    } as const;
  }

  it('inserts the persistence record and returns domain media', async () => {
    const { repository, insert, values, returning } = createInsertRepository([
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
      title: 'Standup',
      type: record.type,
    });
  });

  it('throws when insert returns no records', async () => {
    const { repository } = createInsertRepository([]);

    await expect(repository.create(Media.create())).rejects.toThrow(
      'Media insert returned no record',
    );
  });

  it('returns media when findById finds a record', async () => {
    const { repository, findFirst } = createFindRepository(record);
    const result = await repository.findById(record.id);

    expect(findFirst).toHaveBeenCalledTimes(1);
    expect(findFirst).toHaveBeenCalledWith({ where: { id: record.id } });
    expect(result.snapshot()).toStrictEqual({
      id: record.id,
      transcript: undefined,
      createdAt: record.createdAt,
      url: undefined,
      status: record.status,
      title: record.title,
      type: record.type,
    });
  });

  it('throws when findById finds no record', async () => {
    const { repository } = createFindRepository(undefined);

    await expect(repository.findById(record.id)).rejects.toThrow(
      `Media not found: ${record.id}`,
    );
  });

  it('updates the persistence record and returns domain media', async () => {
    const saved: MediaRecord = {
      ...record,
      url: '9BC85CE2-E4D7-473D-A83F-B8449EB67520',
    };

    const { repository, update, set, returning } = createSaveRepository([
      saved,
    ]);

    const media = Media.reconstitute({
      id: record.id,
      createdAt: record.createdAt,
      url: '9BC85CE2-E4D7-473D-A83F-B8449EB67520',
      status: record.status,
      title: 'Standup',
      type: record.type,
    });

    const result = await repository.save(media);

    expect(update).toHaveBeenCalledTimes(1);
    expect(update).toHaveBeenCalledWith(mediaTable);
    expect(set).toHaveBeenCalledWith(MediaMapper.toPersistence(media));
    expect(returning).toHaveBeenCalledTimes(1);
    expect(result.snapshot().url).toBe('9BC85CE2-E4D7-473D-A83F-B8449EB67520');
  });

  it('throws when update returns no records', async () => {
    const { repository } = createSaveRepository([]);
    const media = Media.reconstitute({
      id: record.id,
      createdAt: record.createdAt,
      status: record.status,
      title: 'Standup',
      type: record.type,
    });

    await expect(repository.save(media)).rejects.toThrow(
      `Media update returned no record: ${record.id}`,
    );
  });

  it('returns all media, newest first', async () => {
    const { repository, findMany } = createFindAllRepository([record]);

    const result = await repository.findAll();

    expect(findMany).toHaveBeenCalledTimes(1);
    expect(findMany).toHaveBeenCalledWith({ orderBy: { createdAt: 'desc' } });
    expect(result.map((media) => media.snapshot())).toStrictEqual([
      MediaMapper.toDomain(record).snapshot(),
    ]);
  });

  it('returns an empty list when there are no records', async () => {
    const { repository } = createFindAllRepository([]);

    await expect(repository.findAll()).resolves.toStrictEqual([]);
  });
});
