import { MediaDtoAssembler } from '@lobetrotter/media/application/adapters/http/assemblers/media-dto.assembler';
import { Media } from '@lobetrotter/media/domain/model';

describe('MediaDtoAssembler', () => {
  const older = Media.reconstitute({
    id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
    createdAt: new Date('2026-12-23T23:21:05.341Z'),
    status: Media.Status.Pending,
    title: 'Older audio',
    type: Media.Type.Audio,
  });

  const newer = Media.reconstitute({
    id: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
    transcript: 'hello',
    createdAt: new Date('2026-12-24T10:00:00.000Z'),
    url: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
    status: Media.Status.Done,
    title: 'Newer audio',
    type: Media.Type.Audio,
  });

  it('assembles a dto with an ISO createdAt and no internal fields', () => {
    expect(MediaDtoAssembler.toDto(newer)).toStrictEqual({
      id: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
      status: Media.Status.Done,
      stored: true,
      title: 'Newer audio',
      type: Media.Type.Audio,
      createdAt: '2026-12-24T10:00:00.000Z',
    });
  });

  it('assembles a list in the given order', () => {
    expect(MediaDtoAssembler.toDtoList([newer, older])).toStrictEqual([
      MediaDtoAssembler.toDto(newer),
      MediaDtoAssembler.toDto(older),
    ]);
  });

  it('assembles an empty list', () => {
    expect(MediaDtoAssembler.toDtoList([])).toStrictEqual([]);
  });
});
