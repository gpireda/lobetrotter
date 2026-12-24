export function ftypBuffer(brand: string, compatible = ''): Buffer {
  const major = Buffer.from(brand);
  const minor = Buffer.alloc(4);
  const compat = Buffer.from(compatible);
  const body = Buffer.concat([major, minor, compat]);
  const header = Buffer.alloc(8);
  header.writeUInt32BE(8 + body.length, 0);
  header.write('ftyp', 4);
  return Buffer.concat([header, body]);
}

export function m4aAudioBuffer(): Buffer {
  return ftypBuffer('M4A ', 'M4A mp42isom');
}

export function mp42AudioBuffer(): Buffer {
  return ftypBuffer('mp42', 'isommp42');
}

export function isomAudioBuffer(): Buffer {
  return ftypBuffer('isom', 'isomiso2mp41');
}

export function wavBuffer(): Buffer {
  return Buffer.from(
    '524946462400000057415645666d7420100000000100010044ac000088580100020010006461746100000000',
    'hex',
  );
}

export function mp3Buffer(): Buffer {
  return Buffer.from([0xff, 0xfb, 0x90, 0x00, 0, 0, 0, 0, 0, 0]);
}

export function pngBuffer(): Buffer {
  return Buffer.from([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0x0d, 0x49, 0x48,
    0x44, 0x52,
  ]);
}

export function sizedM4aBuffer(size: number): Buffer {
  const buffer = Buffer.alloc(size);
  m4aAudioBuffer().copy(buffer);
  return buffer;
}

export const audioUploads = {
  m4a: {
    buffer: m4aAudioBuffer,
    filename: 'clip.m4a',
    contentType: 'audio/mp4',
  },
  mp42: {
    buffer: mp42AudioBuffer,
    filename: 'clip.m4a',
    contentType: 'audio/mp4',
  },
  isom: {
    buffer: isomAudioBuffer,
    filename: 'clip.m4a',
    contentType: 'audio/mp4',
  },
  wav: {
    buffer: wavBuffer,
    filename: 'clip.wav',
    contentType: 'audio/wav',
  },
  mp3: {
    buffer: mp3Buffer,
    filename: 'clip.mp3',
    contentType: 'audio/mpeg',
  },
  pngAsMp4: {
    buffer: pngBuffer,
    filename: 'clip.m4a',
    contentType: 'audio/mp4',
  },
} as const;
