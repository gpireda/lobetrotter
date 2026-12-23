import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../../src/app.module';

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

  it(`${baseUrl} POST`, () => {
    return request(app.getHttpServer())
      .post(baseUrl)
      .expect(201)
      .expect({ created: true });
  });
});
