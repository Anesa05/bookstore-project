import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource, Like } from 'typeorm';
import { User } from '../src/users/user.entity.js';
import { createTestApp, uniq } from './helpers.js';

describe('Register (e2e)', () => {
  let app: INestApplication<App>;
  const tag = uniq();
  const email = (n: number) => `reg-${tag}-${n}@bookstore.test`;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .getRepository(User)
      .delete({ email: Like(`reg-${tag}-%`) });
    await app.close();
  });

  it('creates a customer, logs them in, and never returns the password hash', async () => {
    const res = await http()
      .post('/api/auth/register')
      .send({ name: ' Ana Reader ', email: email(1), password: 'secret123' })
      .expect(201);
    expect(res.body.accessToken).toEqual(expect.any(String));
    expect(res.body.user).toMatchObject({
      name: 'Ana Reader',
      email: email(1),
      role: 'CUSTOMER',
    });
    expect(res.body.user.passwordHash).toBeUndefined();

    const me = await http()
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
    expect(me.body.email).toBe(email(1));

    // A customer is not an admin
    await http()
      .get('/api/admin/users')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(403);
  });

  it('lets the new customer log in with email and password', () =>
    http()
      .post('/api/auth/login')
      .send({ login: email(1), password: 'secret123' })
      .expect(200));

  it('ignores a role sent in the body: you cannot sign up as admin', async () => {
    const res = await http()
      .post('/api/auth/register')
      .send({
        name: 'Sneaky',
        email: email(2),
        password: 'secret123',
        role: 'ADMIN',
      })
      .expect(201);
    expect(res.body.user.role).toBe('CUSTOMER');
  });

  it('returns 409 for an email that is taken, in any letter case', async () => {
    const res = await http()
      .post('/api/auth/register')
      .send({
        name: 'Copy',
        email: email(1).toUpperCase(),
        password: 'secret123',
      })
      .expect(409);
    expect(res.body.message).toContain('already exists');
  });

  it('validates the body', async () => {
    const ok = { name: 'Ana', email: email(3), password: 'secret123' };
    await http()
      .post('/api/auth/register')
      .send({ ...ok, password: 'short' })
      .expect(400);
    await http()
      .post('/api/auth/register')
      .send({ ...ok, password: 'ë'.repeat(40) }) // 80 bytes: bcrypt would cut it
      .expect(400);
    await http()
      .post('/api/auth/register')
      .send({ ...ok, email: 'not-an-email' })
      .expect(400);
    await http()
      .post('/api/auth/register')
      .send({ ...ok, name: '   ' })
      .expect(400);
  });
});
