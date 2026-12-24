import { Env } from '@lobetrotter/config/env.schema';
import {
  FileUploader,
  UploadFileInput,
  UploadFileResult,
} from '@lobetrotter/media/domain/storage';
import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, SupabaseClient } from '@supabase/supabase-js';

@Injectable()
export class SupabaseFileUploader implements FileUploader {
  private readonly client: SupabaseClient;
  private readonly bucket: string;

  private readonly logger = new Logger(SupabaseFileUploader.name);

  constructor(config: ConfigService<Env, true>) {
    this.bucket = config.getOrThrow('SUPABASE_MEDIA_BUCKET', { infer: true });
    this.client = createClient(
      config.getOrThrow('SUPABASE_URL', { infer: true }),
      config.getOrThrow('SUPABASE_SERVICE_ROLE_KEY', { infer: true }),
      {
        auth: {
          persistSession: false,
          autoRefreshToken: false,
        },
      },
    );
  }
  async upload(input: UploadFileInput): Promise<UploadFileResult> {
    this.logger.log(
      `Supabase upload bucket=${this.bucket} path=${input.path} contentType=${input.contentType}`,
    );

    const { data, error } = await this.client.storage
      .from(this.bucket)
      .upload(input.path, input.body, {
        contentType: input.contentType,
        upsert: false,
      });

    if (error) {
      this.logger.error(
        `Supabase upload failed=${this.bucket} path=${input.path}: ${error.message}`,
      );

      throw new Error(`Supabase upload failed: ${error.message}`);
    }

    this.logger.log(
      `Supabase upload ok bucket=${this.bucket} path=${data.path}`,
    );

    return { path: data.path };
  }
}
