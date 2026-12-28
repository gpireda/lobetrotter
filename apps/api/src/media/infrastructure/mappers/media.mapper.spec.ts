import { Media } from '@lobetrotter/media/domain/model';
import { MediaRecord } from '@lobetrotter/media/infrastructure/db/schema';
import { MediaMapper } from '@lobetrotter/media/infrastructure/mappers/media.mapper';

describe('MediaMapper', () => {
  it('maps a new media to a persistence record', () => {
    const media = Media.create();
    const snapshot = media.snapshot();

    expect(MediaMapper.toPersistence(media)).toStrictEqual({
      id: snapshot.id,
      transcript: undefined,
      createdAt: snapshot.createdAt,
      url: undefined,
      status: Media.Status.Pending,
      title: 'Sample media',
      type: Media.Type.Audio,
    });
  });

  it('maps a stored url to persistence', () => {
    const media = Media.create();
    media.updateUrl('87976C84-F19F-449A-BE5D-9A19590C2514');

    expect(MediaMapper.toPersistence(media).url).toBe(
      '87976C84-F19F-449A-BE5D-9A19590C2514',
    );
  });

  it('maps a database record to domain media', () => {
    const record: MediaRecord = {
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      transcript: null,
      createdAt: new Date('2026-12-23T23:21:05.341Z'),
      status: Media.Status.Pending,
      title: 'Standup',
      url: null,
      type: Media.Type.Audio,
    };

    expect(MediaMapper.toDomain(record).snapshot()).toStrictEqual({
      id: record.id,
      transcript: undefined,
      createdAt: record.createdAt,
      status: Media.Status.Pending,
      title: 'Standup',
      url: undefined,
      type: Media.Type.Audio,
    });
  });

  it('keeps transcript and url when present', () => {
    const record: MediaRecord = {
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      transcript: 'hello',
      createdAt: new Date('2026-12-23T23:21:05.341Z'),
      status: Media.Status.Pending,
      title: 'Standup',
      url: 'provider://bucket/clip.m4a',
      type: Media.Type.Audio,
    };

    expect(MediaMapper.toDomain(record).snapshot()).toMatchObject({
      transcript: 'hello',
      url: 'provider://bucket/clip.m4a',
      title: 'Standup',
      status: Media.Status.Pending,
    });
  });

  it('maps database records to domain media in the same order', () => {
    const first: MediaRecord = {
      id: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
      transcript: 'hello',
      createdAt: new Date('2026-12-24T10:00:00.000Z'),
      status: Media.Status.Done,
      title: 'Retro',
      url: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
      type: Media.Type.Audio,
    };

    const second: MediaRecord = {
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      transcript: null,
      createdAt: new Date('2026-12-23T23:21:05.341Z'),
      status: Media.Status.Pending,
      title: 'Retro',
      url: null,
      type: Media.Type.Audio,
    };

    const result = MediaMapper.toDomainList([first, second]);

    expect(result.map((media) => media.snapshot())).toStrictEqual([
      MediaMapper.toDomain(first).snapshot(),
      MediaMapper.toDomain(second).snapshot(),
    ]);
  });

  it('maps no database records to an empty list', () => {
    expect(MediaMapper.toDomainList([])).toStrictEqual([]);
  });
});
