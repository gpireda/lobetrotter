import { Controller, Post } from '@nestjs/common';
import { MediaService } from '../../../domain/services/media.service';

@Controller('/v1/media')
export class MediaController {
  constructor(private readonly mediaService: MediaService) {}

  @Post('/')
  create() {
    return this.mediaService.create();
  }
}
