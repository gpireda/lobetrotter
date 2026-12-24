import type {} from 'multer';
import {
  Controller,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  AudioUpload,
  defaultAudioFilePipe,
} from '@lobetrotter/media/application/adapters/http/pipes';
import { MediaService } from '@lobetrotter/media/domain/services';
import {
  CreateMediaResponseDto,
  createMediaResponseSchema,
} from '@lobetrotter/media/application/adapters/http/dtos';

const FILE_INTERCEPTOR_LIMIT = AudioUpload.maxBytes - 1;

@Controller('/v1/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('/')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FILE_INTERCEPTOR_LIMIT },
    }),
  )
  async create(
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    @UploadedFile(defaultAudioFilePipe) file: Express.Multer.File,
  ): Promise<CreateMediaResponseDto> {
    const media = await this.mediaService.create();
    const { id, status, type, createdAt } = media.snapshot();

    return createMediaResponseSchema.parse({
      id,
      status,
      type,
      createdAt: createdAt.toISOString(),
    });
  }
}
