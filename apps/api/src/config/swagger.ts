import { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { apiReference } from '@scalar/nestjs-api-reference';

export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('Lobetrotter')
    .setDescription(
      'Second brain API. Raw document: [JSON](api-json), [YAML](api-yaml)',
    )
    .setVersion('1.0')
    .setExternalDoc(
      'GitHub repository',
      'https://github.com/gpireda/lobetrotter',
    )
    .setLicense('MIT', 'https://opensource.org/license/mit')
    .build();

  SwaggerModule.setup(
    'api',
    app,
    () => SwaggerModule.createDocument(app, config),
    { ui: false },
  );

  app.use(
    '/api',
    apiReference({
      url: '/api-json',
      pageTitle: 'Lobetrotter API',
      telemetry: false,
      showDeveloperTools: 'never',
      agent: { disabled: true },
    }),
  );
}
