import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../../src/app.module';
import { audioUploads, sizedM4aBuffer } from '@lobetrotter/test/fixtures/media';
import { AudioUpload } from '@lobetrotter/media/application/adapters/http/pipes';

describe('MediaController (e2e)', () => {
  let app: INestApplication;
  const baseUrl = '/v1/media';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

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

  it(`${baseUrl} POST accepts M4A audio`, async () => {
    const response = await postAudio(audioUploads.m4a);

    expect(response.status).toBe(201);
    expect(response.body).toStrictEqual({ created: true });
  });

  it(`${baseUrl} POST accepts mp42 audio`, async () => {
    const response = await postAudio(audioUploads.mp42);

    expect(response.status).toBe(201);
    expect(response.body).toStrictEqual({ created: true });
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
