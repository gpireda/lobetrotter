import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  MEDIA_REPOSITORY,
  MediaRepository,
} from '@lobetrotter/media/domain/repositories';
import { Media } from '@lobetrotter/media/domain/model';
import { FILE_UPLOADER, FileUploader } from '@lobetrotter/media/domain/storage';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly mediaRepository: MediaRepository,
    @Inject(FILE_UPLOADER) private readonly fileUploader: FileUploader,
  ) {}

  async findAll(): Promise<Media[]> {
    this.logger.log('Finding all media');
    return this.mediaRepository.findAll();
  }

  async findById(id: string): Promise<Media> {
    this.logger.log(`Finding media id=${id}`);
    return this.mediaRepository.findById(id);
  }

  async create(
    title: string,
    fileBuffer: Buffer,
    contentType: string,
  ): Promise<Media> {
    this.logger.log(`Creating media contentType=${contentType}`);

    const storedMedia = await this.mediaRepository.create(Media.create(title));
    const id = storedMedia.snapshot().id;

    this.logger.log(`Media created id=${id}`);

    this.upload(id, fileBuffer, contentType);

    return storedMedia;
  }

  private async upload(path: string, body: Buffer, contentType: string) {
    this.logger.log(`Upload started id=${path} contentType=${contentType}`);

    try {
      const uploadResult = await this.fileUploader.upload({
        path,
        body,
        contentType,
      });

      const media = await this.mediaRepository.findById(path);
      media.updateUrl(uploadResult.path);
      await this.mediaRepository.save(media);

      this.logger.log(`Upload saved id=${path} path=${uploadResult.path}`);
    } catch (error) {
      this.logger.error(
        `Upload failed id=${path}`,
        error instanceof Error ? error.stack : String(error),
      );

      try {
        const media = await this.mediaRepository.findById(path);
        media.markError();
        await this.mediaRepository.save(media);
      } catch (persistError) {
        const stack =
          persistError instanceof Error
            ? persistError.stack
            : String(persistError);

        this.logger.error(
          `Could not persist - upload failure id=${path}`,
          stack,
        );
      }
    }
  }
}
