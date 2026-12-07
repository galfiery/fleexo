import { randomUUID } from 'crypto';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types';
import { AppModule } from './../src/app.module';

// Boots the whole application against the database configured for
// NODE_ENV. The requests below only read data: they never write to it.
describe('App (e2e)', () => {
  let app: INestApplication<App>;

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

  it('POST /auth/login rejects an unknown email', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: `${randomUUID()}@example.invalid`, password: 'wrong' })
      .expect(401);
  });

  it('POST /auth/login rejects a malformed body', () => {
    return request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: { $ne: '' } })
      .expect(400)
      .expect((res) => {
        expect(res.body).toMatchObject({
          statusCode: 400,
          message: 'Validation failed',
        });
      });
  });

  it('DELETE /auth/delete-account requires a token', () => {
    return request(app.getHttpServer())
      .delete('/auth/delete-account')
      .expect(401);
  });
});
