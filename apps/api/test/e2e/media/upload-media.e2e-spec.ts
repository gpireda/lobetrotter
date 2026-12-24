import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { audioUploads, sizedM4aBuffer } from '@lobetrotter/test/fixtures/media';
import { AudioUpload } from '@lobetrotter/media/application/adapters/http/pipes';
import { AppModule } from '@lobetrotter/app';
import { createMediaResponseSchema } from '@lobetrotter/media/application/adapters/http/dtos';
import { Media } from '@lobetrotter/media/domain/model';
import { FILE_UPLOADER } from '@lobetrotter/media/domain/storage';

describe('MediaController (e2e)', () => {
  let app: INestApplication;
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
  });

  afterAll(async () => {
    await app.close();
  });

  async function postAudio(upload: {
    buffer: () => Buffer;
    filename: string;
    contentType: string;
  }) {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', upload.buffer(), {
        filename: upload.filename,
        contentType: upload.contentType,
      });
  }

  function expectCreated(body: unknown) {
    const parsed = createMediaResponseSchema.parse(body);
    expect(parsed.status).toBe(Media.Status.Pending);
    expect(parsed.type).toBe(Media.Type.Audio);
    return parsed;
  }

  it(`${baseUrl} POST accepts M4A audio`, async () => {
    const response = await postAudio(audioUploads.m4a);

    expect(response.status).toBe(201);
    expectCreated(response.body);
  });

  it(`${baseUrl} POST accepts mp42 audio`, async () => {
    const response = await postAudio(audioUploads.mp42);

    expect(response.status).toBe(201);
    expectCreated(response.body);
  });

  it(`${baseUrl} POST accepts isom audio`, async () => {
    const response = await postAudio(audioUploads.isom);

    expect(response.status).toBe(201);
    expectCreated(response.body);
  });

  it(`${baseUrl} POST assigns a new id per upload`, async () => {
    const first = await postAudio(audioUploads.m4a);
    const second = await postAudio(audioUploads.m4a);

    expect(first.status).toBe(201);
    expect(second.status).toBe(201);

    expect(expectCreated(first.body).id).not.toBe(
      expectCreated(second.body).id,
    );
  });

  it(`${baseUrl} POST rejects wav`, async () => {
    expect((await postAudio(audioUploads.wav)).status).toBe(400);
  });

  it(`${baseUrl} POST rejects png declared as audio/mp4`, async () => {
    expect((await postAudio(audioUploads.pngAsMp4)).status).toBe(400);
  });

  it(`${baseUrl} POST rejects missing file`, async () => {
    await request(app.getHttpServer()).post(baseUrl).expect(400);
  });

  it(`${baseUrl} POST rejects oversize file`, async () => {
    const response = await postAudio({
      buffer: () => sizedM4aBuffer(AudioUpload.maxBytes),
      filename: audioUploads.m4a.filename,
      contentType: audioUploads.m4a.contentType,
    });

    expect(response.status).toBe(413);
  });
});
