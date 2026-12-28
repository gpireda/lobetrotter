import { AppModule } from '@lobetrotter/app';
import { Env } from '@lobetrotter/config/env.schema';
import { setupSwagger } from '@lobetrotter/config/swagger';
import { StandardSchemaValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, {
    forceCloseConnections: true,
  });

  const config = app.get(ConfigService<Env, true>);

  app.enableShutdownHooks();
  app.enableCors({
    origin: [
      /^http:\/\/localhost:\d+$/,
      /^http:\/\/127\.0\.0\.1:\d+$/,
      /^exp:\/\//,
    ],
  });
  app.useGlobalPipes(new StandardSchemaValidationPipe());

  setupSwagger(app);

  await app.listen(config.getOrThrow('PORT', { infer: true }));
}
bootstrap();
