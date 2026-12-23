import { Injectable } from '@nestjs/common';

@Injectable()
export class MediaService {
  async create() {
    return { created: true };
  }
}
