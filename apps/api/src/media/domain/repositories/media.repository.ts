import { Media } from '@lobetrotter/media/domain/model';

export const MEDIA_REPOSITORY = Symbol('MEDIA_REPOSITORY');
export interface MediaRepository {
  create(media: Media): Promise<Media>;
}
