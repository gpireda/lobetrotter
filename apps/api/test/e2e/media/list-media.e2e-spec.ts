import { AppModule } from '@lobetrotter/app';
import { Media } from '@lobetrotter/media/domain/model';
import {
  MEDIA_REPOSITORY,
  MediaRepository,
} from '@lobetrotter/media/domain/repositories';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';
import { HttpStatus, INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';

describe('MediaController list (e2e)', () => {
  let app: INestApplication;
  let mediaRepository: MediaRepository;
  const baseUrl = '/v1/media';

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
    await app.init();

    mediaRepository = app.get<MediaRepository>(MEDIA_REPOSITORY);
  });

  afterAll(async () => await app.close());

  it(`${baseUrl} GET returns an empty list`, async () => {
    const response = await request(app.getHttpServer()).get(baseUrl);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual([]);
  });

  it(`${baseUrl} GET returns stored media, newest first`, async () => {
    await mediaRepository.create(
      Media.reconstitute({
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        createdAt: new Date('2026-12-23T23:21:05.341Z'),
        status: Media.Status.Pending,
        title: 'Standup',
        type: Media.Type.Audio,
      }),
    );

    await mediaRepository.create(
      Media.reconstitute({
        id: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
        transcript: 'hello',
        createdAt: new Date('2026-12-24T10:00:00.000Z'),
        url: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
        status: Media.Status.Done,
        title: 'Retro',
        type: Media.Type.Audio,
      }),
    );

    const response = await request(app.getHttpServer()).get(baseUrl);

    expect(response.status).toBe(HttpStatus.OK);
    expect(response.body).toStrictEqual([
      {
        id: '9bc85ce2-e4d7-473d-a83f-b8449eb67520',
        status: Media.Status.Done,
        type: Media.Type.Audio,
        title: 'Retro',
        createdAt: '2026-12-24T10:00:00.000Z',
        stored: true,
      },
      {
        id: '3f1c0b6e-7a21-4c0d-9f3a-2b8e1d4c5a67',
        status: Media.Status.Pending,
        type: Media.Type.Audio,
        title: 'Standup',
        createdAt: '2026-12-23T23:21:05.341Z',
        stored: false,
      },
    ]);
  });
});
