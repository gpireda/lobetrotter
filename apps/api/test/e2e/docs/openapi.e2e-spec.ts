import type { OpenAPIObject } from '@nestjs/swagger';
import { AppModule } from '@lobetrotter/app';
import { setupSwagger } from '@lobetrotter/config/swagger';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';
import { HttpStatus, INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';

describe('OpenAPI docs (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture = Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FILE_UPLOADER)
      .useValue({
        upload: async ({ path }: { path: string }) => ({ path }),
      })
      .compile();

    app = (await moduleFixture).createNestApplication();
    setupSwagger(app);

    await app.init();
  });

  afterAll(async () => await app.close());

  it('/api-json GET documents the media endpoints', async () => {
    const response = await request(app.getHttpServer()).get('/api-json');

    expect(response.status).toBe(HttpStatus.OK);

    const { paths } = response.body as OpenAPIObject;
    const { get, post } = paths['/v1/media'];

    expect(get).toMatchObject({
      responses: {
        200: { content: { 'application/json': { schema: { type: 'array' } } } },
      },
    });

    expect(post).toMatchObject({
      requestBody: {
        content: {
          'multipart/form-data': {
            schema: { required: ['file', 'title'] },
          },
        },
      },
      responses: {
        201: {
          content: {
            'application/json': {
              schema: {
                required: [
                  'id',
                  'status',
                  'type',
                  'createdAt',
                  'title',
                  'stored',
                ],
              },
            },
          },
        },
      },
    });
  });
});
