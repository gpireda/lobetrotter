import {
  audioFilePipe,
  AudioUpload,
  defaultAudioFilePipe,
} from './audio-file.pipe';
import {
  isomAudioBuffer,
  m4aAudioBuffer,
  mp3Buffer,
  mp42AudioBuffer,
  pngBuffer,
  sizedM4aBuffer,
  wavBuffer,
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

describe('defaultAudioFilePipe', () => {
  it('accepts iOS-style M4A audio', async () => {
    const file = multerFile(m4aAudioBuffer(), 'clip.m4a', 'audio/mp4');
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('accepts Android-style mp42 audio', async () => {
    const file = multerFile(mp42AudioBuffer(), 'clip.m4a', 'audio/mp4');
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('accepts isom audio', async () => {
    const file = multerFile(isomAudioBuffer(), 'clip.m4a', 'audio/mp4');
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('rejects wav', async () => {
    const file = multerFile(wavBuffer(), 'clip.wav', 'audio/wav');
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects mp3', async () => {
    const file = multerFile(mp3Buffer(), 'clip.mp3', 'audio/mpeg');
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects png', async () => {
    const file = multerFile(pngBuffer(), 'clip.png', 'image/png');
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('rejects png even when client declares audio/mp4', async () => {
    const file = multerFile(pngBuffer(), 'clip.m4a', 'audio/mp4');
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });

  it('accepts a file one byte under the size cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(AudioUpload.maxBytes - 1),
      'clip.m4a',
      'audio/mp4',
    );
    await expect(defaultAudioFilePipe.transform(file)).resolves.toBe(file);
  });

  it('rejects a file at the size cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(AudioUpload.maxBytes),
      'clip.m4a',
      'audio/mp4',
    );
    await expect(defaultAudioFilePipe.transform(file)).rejects.toThrow();
  });
});

describe('audioFilePipe custom maxBytes', () => {
  const maxBytes = 64;
  const pipe = audioFilePipe({ maxBytes });

  it('accepts a file one byte under the custom cap', async () => {
    const file = multerFile(
      sizedM4aBuffer(maxBytes - 1),
      'clip.m4a',
      'audio/mp4',
    );

    await expect(pipe.transform(file)).resolves.toBe(file);
  });

  it('rejects a file at the custom cap', async () => {
    const file = multerFile(sizedM4aBuffer(maxBytes), 'clip.m4a', 'audio/mp4');

    await expect(pipe.transform(file)).rejects.toThrow();
  });

  it('rejects a file over the custom cap that default pipe still accepts', async () => {
    const file = multerFile(
      sizedM4aBuffer(maxBytes + 1),
      'clip.m4a',
      'audio/mp4',
    );

    await expect(pipe.transform(file)).rejects.toThrow();
  });
});
