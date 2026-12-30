import { AppModule } from '@lobetrotter/app';
import { Media } from '@lobetrotter/media/domain/model';
import {
  MEDIA_REPOSITORY,
  MediaRepository,
} from '@lobetrotter/media/domain/repositories';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';
import {
  HttpStatus,
  INestApplication,
  StandardSchemaValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

describe('MediaController get by id (e2e)', () => {
  let app: INestApplication;
  let mediaRepository: MediaRepository;
  const baseUrl = `/v1/media`;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(FILE_UPLOADER)
      .useValue({
        upload: async ({ path }: { path: string }) => ({ path }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new StandardSchemaValidationPipe());
    await app.init();

    mediaRepository = app.get<MediaRepository>(MEDIA_REPOSITORY);
  });

  afterAll(async () => await app.close());

  it(`${baseUrl}/:id GET returns stored false when url is missing and omits url`, async () => {
    const media = await mediaRepository.create(Media.create('Standup'));
    const id = media.snapshot().id;

    const response = await request(app.getHttpServer()).get(`${baseUrl}/${id}`);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual({
      id,
      status: Media.Status.Pending,
      type: Media.Type.Audio,
      title: 'Standup',
      createdAt: media.snapshot().createdAt.toISOString(),
      stored: false,
    });
    expect(response.body).not.toHaveProperty('url');
  });

  it(`${baseUrl}/:id GET flips stored to true once url is persisted and never exposes the url`, async () => {
    const media = await mediaRepository.create(Media.create('Standup'));
    const id = media.snapshot().id;

    const before = await request(app.getHttpServer()).get(`${baseUrl}/${id}`);
    expect(before.body.stored).toBe(false);

    media.updateUrl('internal-bucket-path');
    await mediaRepository.save(media);

    const after = await request(app.getHttpServer()).get(`${baseUrl}/${id}`);
    expect(after.status).toBe(HttpStatus.OK);
    expect(after.body).toMatchObject({ id, stored: true });
    expect(after.body).not.toHaveProperty('url');
  });

  it(`${baseUrl}/:id GET returns 404 for an unknown id`, async () => {
    const response = await request(app.getHttpServer()).get(
      `${baseUrl}/3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67`,
    );

    expect(response.status).toBe(HttpStatus.NOT_FOUND);
  });

  it(`${baseUrl}/:id GET returns 400 for a non-uuid id`, async () => {
    const response = await request(app.getHttpServer()).get(
      `${baseUrl}/not-a-uuid`,
    );

    expect(response.status).toBe(HttpStatus.BAD_REQUEST);
  });
});
