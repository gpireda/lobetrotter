import { MediaStatus, MediaType } from '@/models/media';
import {
  fetchMediaById,
  fetchMediaList,
  postMedia,
} from '@/services/media-api';
import { mediaFixture } from '@/test/media-fixture';
import { Directory, File, Paths } from 'expo-file-system';

const created = {
  id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
  status: MediaStatus.PENDING,
  title: 'Voice memo',
  type: MediaType.AUDIO,
  createdAt: '2026-12-25T12:00:00.000Z',
  stored: false,
};

describe('postMedia', () => {
  const originalUrl = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
    globalThis.fetch = jest.fn();
    clearAudioDirectory();
  });

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = originalUrl;
    jest.restoreAllMocks();
  });

  it('throws when the base URL is missing', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    await expect(
      postMedia(mediaFixture({ uri: 'file://clip.m4a' })),
    ).rejects.toThrow(
      'Invalid environment variables:\n - EXPO_PUBLIC_API_URL: Invalid input: expected string, received undefined',
    );
  });

  it('throws when media has no uri', async () => {
    await expect(postMedia(mediaFixture({ uri: undefined }))).rejects.toThrow(
      'Cannot upload media without a file URI',
    );
  });

  it('throws when the recording file is missing', async () => {
    await expect(
      postMedia(
        mediaFixture({
          uri: new File(Paths.document, 'audio', 'missing.m4a').uri,
        }),
      ),
    ).rejects.toThrow('Recording file is missing');
  });

  it('posts the local file name and falls back to audio/mp4 when type is empty', async () => {
    const file = seedAudio('1735123456789.m4a');
    const append = jest.spyOn(FormData.prototype, 'append');

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    await expect(postMedia(mediaFixture({ uri: file.uri }))).resolves.toEqual(
      created,
    );

    expect(append).toHaveBeenCalledWith(
      'file',
      expect.objectContaining({
        uri: file.uri,
        name: '1735123456789.m4a',
        type: 'audio/mp4',
      }),
    );
    expect(append).toHaveBeenCalledWith('title', 'Voice memo');

    expect(fetch).toHaveBeenCalledWith(
      'http://localhost:3000/v1/media',
      expect.objectContaining({ method: 'POST' }),
    );
  });

  it('posts the file metadata type when the API already accepts it', async () => {
    const file = seedAudio('typed.m4a', 'audio/x-m4a');
    const append = jest.spyOn(FormData.prototype, 'append');

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    await postMedia(mediaFixture({ uri: file.uri }));

    expect(append).toHaveBeenCalledWith(
      'file',
      expect.objectContaining({
        uri: file.uri,
        name: 'typed.m4a',
        type: 'audio/x-m4a',
      }),
    );
  });

  it('throws when the file type is outside the API upload types', async () => {
    const file = seedAudio('clip.wav');

    await expect(postMedia(mediaFixture({ uri: file.uri }))).rejects.toThrow(
      'Cannot upload media with type .wav',
    );
  });

  it('throws when the create response is not the shared schema', async () => {
    const file = seedAudio('1735123456789.m4a');

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ id: 'remote-1' }),
    } as Response);

    await expect(postMedia(mediaFixture({ uri: file.uri }))).rejects.toThrow(
      'Media upload returned an invalid response.',
    );
  });

  it('throws when the upload response is not OK', async () => {
    const file = seedAudio('1735123456789.m4a');

    jest.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 503,
    } as Response);

    await expect(postMedia(mediaFixture({ uri: file.uri }))).rejects.toThrow(
      'Media upload failed with status 503',
    );
  });

  it('appends a file part whose bytes match the recording', async () => {
    const file = seedAudio('1735123456789.m4a');
    const append = jest.spyOn(FormData.prototype, 'append');

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    await postMedia(mediaFixture({ uri: file.uri }));

    const filePart = append.mock.calls.find(
      ([name]) => name === 'file',
    )?.[1] as unknown as { bytes: () => Promise<Uint8Array> };

    expect(filePart).toBeDefined();

    const bytes = await filePart.bytes();
    expect(new TextDecoder().decode(bytes)).toBe('memo-bytes');
  });
});

describe('fetchMediaList', () => {
  const originalUrl = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
    globalThis.fetch = jest.fn();
  });

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = originalUrl;
    jest.restoreAllMocks();
  });

  it('throws when the base URL is missing without calling fetch', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    await expect(fetchMediaList()).rejects.toThrow(
      'Invalid environment variables:',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('gets /v1/media without a double slash and returns the parsed list', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000/';
    const list = [
      created,
      { ...created, id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a68' },
    ];

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => list,
    } as Response);

    await expect(fetchMediaList()).resolves.toEqual(list);
    expect(fetch).toHaveBeenCalledWith('http://localhost:3000/v1/media');
  });

  it('returns an empty array when the API returns no media', async () => {
    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => [],
    } as Response);

    await expect(fetchMediaList()).resolves.toEqual([]);
  });

  it('throws when the list response is not OK', async () => {
    jest.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 500,
    } as Response);

    await expect(fetchMediaList()).rejects.toThrow(
      'Failed to fetch media list with status 500',
    );
  });

  it('throws when the list response fails schema validation', async () => {
    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => [{ id: 'not-a-uuid' }],
    } as Response);

    await expect(fetchMediaList()).rejects.toThrow(
      'Media list returned an invalid response',
    );
  });
});

describe('fetchMedia', () => {
  const originalUrl = process.env.EXPO_PUBLIC_API_URL;
  const storedDto = { ...created, stored: true };

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000';
    globalThis.fetch = jest.fn();
  });

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = originalUrl;
    jest.restoreAllMocks();
  });

  it('throws when the base URL is missing without calling fetch', async () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    await expect(fetchMediaById(created.id)).rejects.toThrow(
      'Invalid environment variables:',
    );
    expect(fetch).not.toHaveBeenCalled();
  });

  it('gets /v1/media/:id without a double slash and returns stored dto', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'http://localhost:3000/';

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => storedDto,
    } as Response);

    await expect(fetchMediaById(created.id)).resolves.toEqual(storedDto);
    expect(fetch).toHaveBeenCalledWith(
      `http://localhost:3000/v1/media/${created.id}`,
    );
  });

  it('throws when the single media response is not OK (404, 500)', async () => {
    jest.mocked(fetch).mockResolvedValue({
      ok: false,
      status: 404,
    } as Response);

    await expect(fetchMediaById(created.id)).rejects.toThrow(
      'Failed to fetch media with status 404',
    );
  });

  it('throws when the response fails schema validation or exposes url', async () => {
    jest
      .mocked(fetch)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ ...storedDto, url: 'bucket/path' }),
      } as Response)
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          id: created.id,
          status: created.status,
          type: created.type,
          title: created.title,
          createdAt: created.createdAt,
        }),
      } as Response);

    await expect(fetchMediaById(created.id)).rejects.toThrow(
      'Media returned an invalid response',
    );
    await expect(fetchMediaById(created.id)).rejects.toThrow(
      'Media returned an invalid response',
    );
  });
});

function clearAudioDirectory() {
  const directory = new Directory(Paths.document, 'audio');

  if (!directory.exists) return;

  directory.delete();
}

function seedAudio(name: string, mime?: string) {
  const directory = new Directory(Paths.document, 'audio');
  directory.create({ intermediates: true, idempotent: true });

  if (mime) return directory.createFile(name, mime);

  const file = new File(directory, name);
  file.writeSync('memo-bytes');
  return file;
}
