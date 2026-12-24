import {
  Media,
  MediaStatus,
  MediaType,
} from '@lobetrotter/media/domain/model/media';

describe('Media', () => {
  it('creates pending audio with no id', () => {
    const media = Media.create();
    const snapshot = media.snapshot();

    expect(snapshot.id).toBeUndefined();
    expect(snapshot.status).toBe(Media.Status.Pending);
    expect(snapshot.type).toBe(Media.Type.Audio);
    expect(snapshot.createdAt).toBeInstanceOf(Date);
    expect(Number.isNaN(snapshot.createdAt.getTime())).toBe(false);
  });

  it('reconstitues a persisted media', () => {
    const createdAt = new Date('2026-12-23T23:21:05.341Z');
    const media = Media.reconstitute({
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      transcript: undefined,
      createdAt,
      url: undefined,
      status: Media.Status.Pending,
      type: Media.Type.Audio,
    });

    expect(media.snapshot()).toStrictEqual({
      id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
      transcript: undefined,
      createdAt,
      url: undefined,
      status: Media.Status.Pending,
      type: Media.Type.Audio,
    });
  });

  it('copies createdAt in snapshot', () => {
    const media = Media.create();
    const snapshot = media.snapshot();
    snapshot.createdAt.setTime(0);

    expect(media.snapshot().createdAt.getTime()).not.toBe(0);
  });

  it('rejects an invalid status', () => {
    expect(() =>
      Media.reconstitute({
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: new Date(),
        status: 'NOPE' as MediaStatus,
        type: Media.Type.Audio,
      }),
    ).toThrow('Invalid media status: NOPE');
  });

  it('rejects an invalid type', () => {
    expect(() =>
      Media.reconstitute({
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: new Date(),
        status: Media.Status.Pending,
        type: 'UNKNOWN' as MediaType,
      }),
    ).toThrow('Invalid media type: UNKNOWN');
  });

  it('rejects an invalid createdAt', () => {
    expect(() =>
      Media.reconstitute({
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: new Date('invalid'),
        status: Media.Status.Pending,
        type: Media.Type.Audio,
      }),
    ).toThrow('Invalid media createdAt');
  });
});
