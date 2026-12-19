import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true }));
    await app.init();
  });

  it('rejects a wrong password', () =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ login: 'admin', password: 'wrong' })
      .expect(401));

  it('logs in the demo admin and opens an admin route', async () => {
    const res = await request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        login: 'admin',
        password: process.env.ADMIN_PASSWORD,
      })
      .expect(200);

    await request(app.getHttpServer())
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
  });

  it('also accepts the email address as the login', () =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .send({
        login: process.env.ADMIN_EMAIL,
        password: process.env.ADMIN_PASSWORD,
      })
      .expect(200));

  it('blocks admin routes without a token', () =>
    request(app.getHttpServer()).get('/api/admin/users').expect(401));

  afterAll(async () => {
    await app.close();
  });
});
