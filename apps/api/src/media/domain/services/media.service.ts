import { Inject, Injectable } from '@nestjs/common';
import {
  MEDIA_REPOSITORY,
  MediaRepository,
} from '@lobetrotter/media/domain/repositories';
import { Media } from '@lobetrotter/media/domain/model';

@Injectable()
export class MediaService {
  constructor(
    @Inject(MEDIA_REPOSITORY) private readonly mediaRepository: MediaRepository,
  ) {}
  async create(): Promise<Media> {
    const media = Media.create();
    return await this.mediaRepository.create(media);
  }
}
