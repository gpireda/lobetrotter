import { ParseFilePipeBuilder } from '@nestjs/common';
import { mediaUpload } from '@lobetrotter/api-schema';

function escapeRegExp(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

const mediaUploadMime = new RegExp(
  `^(${mediaUpload.mimes.map(escapeRegExp).join('|')})$`,
);

type AudioFilePipeOptions = {
  maxBytes?: number;
};

export function audioFilePipe(options: AudioFilePipeOptions = {}) {
  return new ParseFilePipeBuilder()
    .addFileTypeValidator({
      fileType: mediaUploadMime,
    })
    .addMaxSizeValidator({ maxSize: options.maxBytes ?? mediaUpload.maxBytes })
    .build();
}

export const defaultAudioFilePipe = audioFilePipe();
