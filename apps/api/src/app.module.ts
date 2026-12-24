import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { envSchema, type Env } from '@lobetrotter/config/env.schema';
import { MediaController } from '@lobetrotter/media/application/adapters/http';
import { MediaService } from '@lobetrotter/media/domain/services';
import { DrizzleMediaRepository } from '@lobetrotter/media/infrastructure/repositories';
import { MEDIA_REPOSITORY } from '@lobetrotter/media/domain/repositories';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';
import { SupabaseFileUploader } from '@lobetrotter/media/infrastructure/storage';
import { relations } from '@lobetrotter/media/infrastructure/db/schema';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validationSchema: envSchema,
    }),
    DrizzleModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        drizzle,
        relations,
        connection: {
          connectionString: config.getOrThrow('DATABASE_URL', { infer: true }),
          max: 10,
          idleTimeoutMillis: 30_000,
          connectionTimeoutMillis: 5_000,
        },
      }),
    }),
  ],
  controllers: [MediaController],
  providers: [
    MediaService,
    {
      provide: MEDIA_REPOSITORY,
      useClass: DrizzleMediaRepository,
    },
    { provide: FILE_UPLOADER, useClass: SupabaseFileUploader },
  ],
})
export class AppModule {}
