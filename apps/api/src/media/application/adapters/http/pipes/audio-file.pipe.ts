import { ParseFilePipeBuilder } from '@nestjs/common';

export const AudioUpload = {
  maxBytes: 25 * 1024 * 1024,
  mime: /^audio\/(x-m4a|mp4)|video\/mp4$/,
} as const;

type AudioFilePipeOptions = {
  maxBytes?: number;
};

export function audioFilePipe(options: AudioFilePipeOptions = {}) {
  return new ParseFilePipeBuilder()
    .addFileTypeValidator({
      fileType: AudioUpload.mime,
    })
    .addMaxSizeValidator({ maxSize: options.maxBytes ?? AudioUpload.maxBytes })
    .build();
}

export const defaultAudioFilePipe = audioFilePipe();
