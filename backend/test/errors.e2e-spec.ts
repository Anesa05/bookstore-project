import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { adminToken, createTestApp, randomIsbn13, uniq } from './helpers.js';

describe('Error responses (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  const http = () => request(app.getHttpServer());
  const as = (req: request.Test) => req.set('Authorization', `Bearer ${admin}`);

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
  });
  afterAll(() => app.close());

  it('gives one clear message per field', async () => {
    const res = await http().post('/api/auth/login').send({}).expect(400);
    expect(res.body).toEqual({
      statusCode: 400,
      error: 'Bad Request',
      message: ['Enter your username or email', 'Enter your password'],
    });
  });

  it('answers unknown routes and bad JSON with the same JSON shape', async () => {
    const missing = await http().get('/api/nope').expect(404);
    expect(missing.body).toMatchObject({ statusCode: 404 });
    const bad = await http()
      .post('/api/auth/login')
      .set('Content-Type', 'application/json')
      .send('{bad')
      .expect(400);
    expect(bad.body).toMatchObject({ statusCode: 400 });
  });

  it('turns a database race into a 409, not a 500', async () => {
    const tag = uniq();
    const authorId = (
      await as(http().post('/api/authors'))
        .send({ name: `Err ${tag}` })
        .expect(201)
    ).body.id as number;
    const genreId = (
      await as(http().post('/api/genres'))
        .send({ name: `Err ${tag}` })
        .expect(201)
    ).body.id as number;
    const book = {
      title: `Err ${tag}`,
      isbn: randomIsbn13(),
      price: 5,
      authorId,
      genreId,
    };

    try {
      // Both pass the "ISBN already used?" check; the unique index stops one
      const results = await Promise.all([
        as(http().post('/api/books')).send(book),
        as(http().post('/api/books')).send(book),
      ]);
      expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
    } finally {
      const list = await http().get(
        `/api/books?search=${encodeURIComponent(`Err ${tag}`)}`,
      );
      for (const b of list.body.items as { id: number }[]) {
        await as(http().delete(`/api/books/${b.id}`));
      }
      await as(http().delete(`/api/authors/${authorId}`));
      await as(http().delete(`/api/genres/${genreId}`));
    }
  });
});
