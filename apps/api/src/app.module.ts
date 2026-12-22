import { Module } from '@nestjs/common';
import { MediaController } from './media/application/adapters/http'
import { MediaService } from './media/domain/services';

@Module({
  imports: [],
  controllers: [MediaController],
  providers: [MediaService],
})
export class AppModule { }
