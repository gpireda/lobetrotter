import {
  GetMediaListResponseDto,
  GetMediaResponseDto,
} from '@lobetrotter/api-schema';
import { Media } from '@lobetrotter/media/domain/model';

export class MediaDtoAssembler {
  static toDto(media: Media): GetMediaResponseDto {
    const { id, status, type, createdAt, title } = media.snapshot();

    return { id, status, type, createdAt: createdAt.toISOString(), title };
  }

  static toDtoList(mediaList: Media[]): GetMediaListResponseDto {
    return mediaList.map(MediaDtoAssembler.toDto);
  }
}
