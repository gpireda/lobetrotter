import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../../src/app.module';
import {
  m4aAudioBuffer,
  mp42AudioBuffer,
  pngBuffer,
  sizedM4aBuffer,
  wavBuffer,
} from '@lobetrotter/test/fixtures/media';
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

  it(`${baseUrl} POST accepts M4A audio`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', m4aAudioBuffer(), {
        filename: 'clip.m4a',
        contentType: 'audio/mp4',
      })
      .expect(201)
      .expect({ created: true });
  });

  it(`${baseUrl} POST accepts mp42 audio`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', mp42AudioBuffer(), {
        filename: 'clip.m4a',
        contentType: 'audio/mp4',
      })
      .expect(201)
      .expect({ created: true });
  });

  it(`${baseUrl} POST rejects wav`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', wavBuffer(), {
        filename: 'clip.m4a',
        contentType: 'audio/wav',
      })
      .expect(400);
  });

  it(`${baseUrl} POST rejects png declared as audio/mp4`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', pngBuffer(), {
        filename: 'clip.m4a',
        contentType: 'audio/mp4',
      })
      .expect(400);
  });

  it(`${baseUrl} POST rejects missing file`, () => {
    return request(app.getHttpServer()).post(baseUrl).expect(400);
  });

  it(`${baseUrl} POST rejects oversize file`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .attach('file', sizedM4aBuffer(AudioUpload.maxBytes), {
        filename: 'clip.m4a',
        contentType: 'audio/mp4',
      })
      .expect(413);
  });
});
