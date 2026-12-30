import {
  createMediaResponseSchema,
  createMediaTitleSchema,
  GetMediaResponseDto,
  getMediaResponseSchema,
} from '@lobetrotter/api-schema';
import { Media } from '@lobetrotter/media/domain/model';

const valid: GetMediaResponseDto = {
  id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
  status: Media.Status.Pending,
  type: Media.Type.Audio,
  createdAt: '2026-12-23T23:21:05.341Z',
  title: 'Sample title',
  stored: false,
};

describe('createMediaResponseSchema', () => {
  it('accepts a persisted create response', () => {
    expect(createMediaResponseSchema.parse(valid)).toStrictEqual(valid);
  });

  it('rejects a missing id', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { id: _, ...body } = valid;
    expect(createMediaResponseSchema.safeParse(body).success).toBe(false);
  });

  it('rejects an non-uuid id', () => {
    expect(
      createMediaResponseSchema.safeParse({ ...valid, id: 'media-1' }).success,
    ).toBe(false);
  });

  it('rejects an unknown status', () => {
    expect(
      createMediaResponseSchema.safeParse({ ...valid, status: 'NOPE' }).success,
    ).toBe(false);
  });

  it('rejects an unknown type', () => {
    expect(
      createMediaResponseSchema.safeParse({ ...valid, type: 'UNKNOWN' })
        .success,
    ).toBe(false);
  });

  it('rejects a Date createdAt', () => {
    expect(
      createMediaResponseSchema.safeParse({
        ...valid,
        createdAt: new Date(valid.createdAt),
      }).success,
    ).toBe(false);
  });

  it('rejects extra keys', () => {
    expect(
      createMediaResponseSchema.safeParse({
        ...valid,
        transcript: 'hello',
      }).success,
    ).toBe(false);
  });

  it('rejects a missing title', () => {
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { title: _, ...body } = valid;

    expect(createMediaResponseSchema.safeParse(body).success).toBe(false);
  });

  it('rejects a non-boolean stored flag', () => {
    expect(
      createMediaResponseSchema.safeParse({ ...valid, stored: 'yes' }).success,
    ).toBe(false);
  });
});

describe('getMediaResponseSchema', () => {
  it('accepts stored true and rejects an exposed url key', () => {
    const storedDto: GetMediaResponseDto = { ...valid, stored: true };

    expect(getMediaResponseSchema.parse(storedDto)).toStrictEqual(storedDto);
    expect(
      getMediaResponseSchema.safeParse({
        ...storedDto,
        url: 'internal-bucket-path',
      }).success,
    ).toBe(false);
  });
});

describe('createMediaTitleSchema', () => {
  it('trims the title', () => {
    expect(createMediaTitleSchema.parse('   Standup ')).toBe('Standup');
  });

  it.each([undefined, '', '   '])('rejects %p', (title) => {
    expect(createMediaTitleSchema.safeParse(title).success).toBe(false);
  });
});
