import { Media } from '@lobetrotter/media/domain/model';

export const MEDIA_REPOSITORY = Symbol('MEDIA_REPOSITORY');
export interface MediaRepository {
  create(media: Media): Promise<Media>;
  save(media: Media): Promise<Media>;
  findAll(): Promise<Media[]>;
  findById(id: string): Promise<Media>;
}
