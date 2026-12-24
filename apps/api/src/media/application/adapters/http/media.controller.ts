import type {} from 'multer';
import {
  Controller,
  Logger,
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
  private readonly logger = new Logger(MediaController.name);

  constructor(private readonly mediaService: MediaService) {}

  @Post('/')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: FILE_INTERCEPTOR_LIMIT },
    }),
  )
  async create(
    @UploadedFile(defaultAudioFilePipe) file: Express.Multer.File,
  ): Promise<CreateMediaResponseDto> {
    this.logger.log(
      `POST /v1/media filename=${file.originalname} size=${file.size} mimetype=${file.mimetype}`,
    );

    const media = await this.mediaService.create(file.buffer, file.mimetype);
    const { id, status, type, createdAt } = media.snapshot();

    this.logger.log(`POST /v1/media created id=${id} status=${status}`);

    return createMediaResponseSchema.parse({
      id,
      status,
      type,
      createdAt: createdAt.toISOString(),
    });
  }
}
