import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { envSchema } from './config/env.schema';
import { MediaController } from './media/application/adapters/http';
import { MediaService } from './media/domain/services';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
  ],
  controllers: [MediaController],
  providers: [MediaService],
})
export class AppModule {}
