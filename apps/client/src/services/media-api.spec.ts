import { MediaStatus, MediaType } from "@/models/media";
import { postMedia } from "@/services/media-api";
import { mediaFixture } from "@/test/media-fixture";
import { Directory, File, Paths } from "expo-file-system";

const created = {
  id: "3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67",
  status: MediaStatus.PENDING,
  title: "Voice memo",
  type: MediaType.AUDIO,
  createdAt: "2026-12-25T12:00:00.000Z",
};

describe("postMedia", () => {
  const originalUrl = process.env.EXPO_PUBLIC_API_URL;

  beforeEach(() => {
    process.env.EXPO_PUBLIC_API_URL = "http://localhost:3000";
    globalThis.fetch = jest.fn();
    clearAudioDirectory();
  });

  afterEach(() => {
    process.env.EXPO_PUBLIC_API_URL = originalUrl;
    jest.restoreAllMocks();
  });

  it("throws when the base URL is missing", async () => {
    delete process.env.EXPO_PUBLIC_API_URL;

    await expect(
      postMedia(mediaFixture({ uri: "file://clip.m4a" })),
    ).rejects.toThrow(
      "Invalid environment variables:\n - EXPO_PUBLIC_API_URL: Invalid input: expected string, received undefined",
    );
  });

  it("throws when media has no uri", async () => {
    await expect(postMedia(mediaFixture({ uri: undefined }))).rejects.toThrow(
      "Cannot upload media without a file URI",
    );
  });

  it("throws when the recording file is missing", async () => {
    await expect(
      postMedia(
        mediaFixture({
          uri: new File(Paths.document, "audio", "missing.m4a").uri,
        }),
      ),
    ).rejects.toThrow("Recording file is missing");
  });

  it("posts the local file name and falls back to audio/mp4 when type is empty", async () => {
    const file = seedAudio("1735123456789.m4a");
    const append = jest.spyOn(FormData.prototype, "append");

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    await expect(postMedia(mediaFixture({ uri: file.uri }))).resolves.toEqual(
      created,
    );

    expect(append).toHaveBeenCalledWith(
      "file",
      expect.objectContaining({
        uri: file.uri,
        name: "1735123456789.m4a",
        type: "audio/mp4",
      }),
    );
    expect(append).toHaveBeenCalledWith("title", "Voice memo");

    expect(fetch).toHaveBeenCalledWith(
      "http://localhost:3000/v1/media",
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("posts the file metadata type when the API already accepts it", async () => {
    const file = seedAudio("typed.m4a", "audio/x-m4a");
    const append = jest.spyOn(FormData.prototype, "append");

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => created,
    } as Response);

    await postMedia(mediaFixture({ uri: file.uri }));

    expect(append).toHaveBeenCalledWith(
      "file",
      expect.objectContaining({
        uri: file.uri,
        name: "typed.m4a",
        type: "audio/x-m4a",
      }),
    );
  });

  it("throws when the file type is outside the API upload types", async () => {
    const file = seedAudio("clip.wav");

    await expect(postMedia(mediaFixture({ uri: file.uri }))).rejects.toThrow(
      "Cannot upload media with type .wav",
    );
  });

  it("throws when the create response is not the shared schema", async () => {
    const file = seedAudio("1735123456789.m4a");

    jest.mocked(fetch).mockResolvedValue({
      ok: true,
      json: async () => ({ id: "remote-1" }),
    } as Response);

    await expect(postMedia(mediaFixture({ uri: file.uri }))).rejects.toThrow(
      "Media upload returned an invalid response.",
    );
  });
});

function clearAudioDirectory() {
  const directory = new Directory(Paths.document, "audio");

  if (!directory.exists) return;

  directory.delete();
}

function seedAudio(name: string, mime?: string) {
  const directory = new Directory(Paths.document, "audio");
  directory.create({ intermediates: true, idempotent: true });

  if (mime) return directory.createFile(name, mime);

  const file = new File(directory, name);
  file.writeSync("memo-bytes");
  return file;
}
