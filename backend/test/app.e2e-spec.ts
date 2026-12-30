import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { createCustomer, createTestApp } from './helpers.js';
import { DataSource } from 'typeorm';
import { Role, User } from '../src/users/user.entity.js';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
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

  it('ignores spaces around the login', () =>
    request(app.getHttpServer())
      .post('/api/auth/login')
      .send({ login: ' admin ', password: process.env.ADMIN_PASSWORD })
      .expect(200));

  it('blocks admin routes for a customer', async () => {
    const customer = await createCustomer(app);
    await request(app.getHttpServer())
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${customer.token}`)
      .expect(403);
    await customer.cleanup();
  });

  it('applies a changed role or a deleted account to tokens already given out', async () => {
    const staff = await createCustomer(app);
    const users = app.get(DataSource).getRepository(User);
    const open = (path: string) =>
      request(app.getHttpServer())
        .get(path)
        .set('Authorization', `Bearer ${staff.token}`);

    await users.update(staff.user.id, { role: Role.ADMIN });
    await open('/api/admin/users').expect(200);
    await users.update(staff.user.id, { role: Role.CUSTOMER });
    await open('/api/admin/users').expect(403);
    await staff.cleanup();
    await open('/api/auth/me').expect(401);
  });

  it('stops password guessing after too many attempts', async () => {
    const limit = process.env.AUTH_RATE_LIMIT;
    process.env.AUTH_RATE_LIMIT = '1';
    try {
      const guess = () =>
        request(app.getHttpServer())
          .post('/api/auth/login')
          .send({ login: 'admin', password: 'wrong' });
      await guess();
      const res = await guess().expect(429);
      expect(res.body.message).toContain('Too many attempts');
    } finally {
      process.env.AUTH_RATE_LIMIT = limit;
    }
  });

  it('reports that it is healthy, with safe headers', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200, { status: 'ok' });
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('blocks admin routes without a token', () =>
    request(app.getHttpServer()).get('/api/admin/users').expect(401));
});
