import type {} from 'multer';
import { mediaUpload } from '@lobetrotter/api-schema';
import {
  audioFilePipe,
  defaultAudioFilePipe,
} from '@lobetrotter/media/application/adapters/http/pipes';
import {
  audioUploads,
  pngBuffer,
  sizedM4aBuffer,
} from '@lobetrotter/test/fixtures/media';

function multerFile(
  buffer: Buffer,
  originalname: string,
  mimetype: string,
): Express.Multer.File {
  return {
    fieldname: 'file',
    originalname,
    mimetype,
    size: buffer.length,
    buffer,
  } as Express.Multer.File;
}

function uploadFile(upload: {
  buffer: () => Buffer;
  filename: string;
  contentType: string;
}): Express.Multer.File {
  return multerFile(upload.buffer(), upload.filename, upload.contentType);
}

describe('defaultAudioFilePipe', () => {
  it('accepts iOS-style M4A audio', async () => {
    const file = uploadFile(audioUploads.m4a);
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('accepts Android-style mp42 audio', async () => {
    const file = uploadFile(audioUploads.mp42);
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('accepts isom audio', async () => {
    const file = uploadFile(audioUploads.isom);
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('rejects wav', async () => {
    const file = uploadFile(audioUploads.wav);
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects mp3', async () => {
    const file = uploadFile(audioUploads.mp3);
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects png', async () => {
    const file = multerFile(pngBuffer(), 'clip.png', 'image/png');
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects png even when client declares audio/mp4', async () => {
    const file = uploadFile(audioUploads.pngAsMp4);
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('accepts a file one byte under the size cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(mediaUpload.maxBytes - 1),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('rejects a file at the size cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(mediaUpload.maxBytes),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects wav even when client declares audio/mp4', async () => {
    const file = multerFile(
      audioUploads.wav.buffer(),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects an empty buffer', async () => {
    const file = multerFile(
      Buffer.alloc(0),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects a missing file', async () => {
    await expect(
      defaultAudioFilePipe.transform(
        undefined as unknown as Express.Multer.File,
      ),
    ).rejects.toThrow();
  });
});

describe('audioFilePipe custom maxBytes', () => {
  const maxBytes = 64;
  const pipe = audioFilePipe({ maxBytes });

  it('accepts a file one byte under the custom cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(maxBytes - 1),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );

    await expect(pipe.transform(file)).resolves.toBe(file);
  });

  it('rejects a file at the custom cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(maxBytes),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );

    await expect(pipe.transform(file)).rejects.toThrow();
  });

  it('rejects a file over the custom cap that default pipe still accepts', async () => {
    const file = multerFile(
      sizedM4aBuffer(maxBytes + 1),
      audioUploads.m4a.filename,
      audioUploads.m4a.contentType,
    );

    await expect(pipe.transform(file)).rejects.toThrow();
  });
});
