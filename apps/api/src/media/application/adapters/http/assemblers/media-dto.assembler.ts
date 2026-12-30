import {
  GetMediaListResponseDto,
  GetMediaResponseDto,
} from '@lobetrotter/api-schema';
import { Media } from '@lobetrotter/media/domain/model';

export class MediaDtoAssembler {
  static toDto(media: Media): GetMediaResponseDto {
    const { id, status, type, createdAt, title, url } = media.snapshot();

    return {
      id,
      status,
      type,
      createdAt: createdAt.toISOString(),
      title,
      stored: Boolean(url && url.length > 0),
    };
  }

  static toDtoList(mediaList: Media[]): GetMediaListResponseDto {
    return mediaList.map(MediaDtoAssembler.toDto);
  }
}
