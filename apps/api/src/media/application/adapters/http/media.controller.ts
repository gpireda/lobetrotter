import type {} from 'multer';
import {
  Body,
  Controller,
  Get,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { defaultAudioFilePipe } from '@lobetrotter/media/application/adapters/http/pipes';
import { MediaService } from '@lobetrotter/media/domain/services';
import {
  CreateMediaResponseDto,
  createMediaResponseSchema,
  createMediaTitleSchema,
  GetMediaListResponseDto,
  getMediaListResponseSchema,
  GetMediaResponseDto,
  getMediaResponseSchema,
  mediaUpload,
} from '@lobetrotter/api-schema';
import { MediaDtoAssembler } from '@lobetrotter/media/application/adapters/http/assemblers';
import {
  ApiBadRequestResponse,
  ApiBody,
  ApiConsumes,
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiPayloadTooLargeResponse,
} from '@nestjs/swagger';

const FILE_INTERCEPTOR_LIMIT = mediaUpload.maxBytes - 1;

@Controller('/v1/media')
export class MediaController {
  private readonly logger = new Logger(MediaController.name);

  constructor(private readonly mediaService: MediaService) {}

  @Get('/')
  @ApiOperation({ summary: 'List all media, newest first' })
  @ApiOkResponse({
    description: 'Stored media',
    standardSchema: getMediaListResponseSchema,
  })
  async findAll(): Promise<GetMediaListResponseDto> {
    const mediaList = await this.mediaService.findAll();

    return getMediaListResponseSchema.parse(
      MediaDtoAssembler.toDtoList(mediaList),
    );
  }

  @Get('/:id')
  @ApiOperation({ summary: 'Find a media by id' })
  @ApiOkResponse({
    description: 'Stored media',
    standardSchema: getMediaResponseSchema,
  })
  async findById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<GetMediaResponseDto> {
    const media = await this.mediaService.findById(id);

    return getMediaResponseSchema.parse(MediaDtoAssembler.toDto(media));
  }

  @Post('/')
  @ApiOperation({ summary: 'Upload a media file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: [mediaUpload.field, 'title'],
      properties: {
        [mediaUpload.field]: { type: 'string', format: 'binary' },
        title: { type: 'string', minLength: 1 },
      },
    },
  })
  @ApiCreatedResponse({
    description: 'Media created',
    standardSchema: createMediaResponseSchema,
  })
  @ApiBadRequestResponse({ description: 'Missing file or unsupported type' })
  @ApiPayloadTooLargeResponse({ description: 'File is too large' })
  @UseInterceptors(
    FileInterceptor(mediaUpload.field, {
      limits: { fileSize: FILE_INTERCEPTOR_LIMIT },
    }),
  )
  async create(
    @UploadedFile(defaultAudioFilePipe) file: Express.Multer.File,
    @Body('title', { schema: createMediaTitleSchema }) title: string,
  ): Promise<CreateMediaResponseDto> {
    this.logger.log(
      `POST /v1/media filename=${file.originalname} size=${file.size} mimetype=${file.mimetype}`,
    );

    const media = await this.mediaService.create(
      title,
      file.buffer,
      file.mimetype,
    );
    const { id, status } = media.snapshot();

    this.logger.log(`POST /v1/media created id=${id} status=${status}`);

    return createMediaResponseSchema.parse(MediaDtoAssembler.toDto(media));
  }
}
