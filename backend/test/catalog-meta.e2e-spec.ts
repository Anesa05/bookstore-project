import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { adminToken, createCustomer, createTestApp, uniq } from './helpers.js';

describe('Authors and genres (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let customer: Awaited<ReturnType<typeof createCustomer>>;
  const http = () => request(app.getHttpServer());

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
  });

  afterAll(async () => {
    await customer.cleanup();
    await app.close();
  });

  describe('authors', () => {
    it('lets an admin create, read, update and delete an author', async () => {
      const name = `Test Author ${uniq()}`;
      const created = await http()
        .post('/api/authors')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name, bio: 'Writes tests.' })
        .expect(201);
      expect(created.body).toMatchObject({ name, bio: 'Writes tests.' });
      const id = created.body.id as number;

      const list = await http().get('/api/authors').expect(200);
      expect(list.body.some((a: { id: number }) => a.id === id)).toBe(true);

      const updated = await http()
        .put(`/api/authors/${id}`)
        .set('Authorization', `Bearer ${admin}`)
        .send({ name: `${name} Jr.` })
        .expect(200);
      expect(updated.body).toMatchObject({ name: `${name} Jr.`, bio: null });

      await http()
        .delete(`/api/authors/${id}`)
        .set('Authorization', `Bearer ${admin}`)
        .expect(204);
      await http().get(`/api/authors/${id}`).expect(404);
    });

    it('rejects an empty name with 400', () =>
      http()
        .post('/api/authors')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name: '' })
        .expect(400));

    it('returns 401 without a token and 403 for a customer', async () => {
      await http().post('/api/authors').send({ name: 'Nope' }).expect(401);
      await http()
        .post('/api/authors')
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ name: 'Nope' })
        .expect(403);
    });

    it('returns 404 when updating an author that does not exist', () =>
      http()
        .put('/api/authors/999999999')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name: 'Ghost' })
        .expect(404));
  });

  describe('genres', () => {
    it('lets an admin create, rename and delete a genre', async () => {
      const name = `Test Genre ${uniq()}`;
      const created = await http()
        .post('/api/genres')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name })
        .expect(201);
      const id = created.body.id as number;

      const list = await http().get('/api/genres').expect(200);
      expect(list.body.some((g: { id: number }) => g.id === id)).toBe(true);

      await http()
        .put(`/api/genres/${id}`)
        .set('Authorization', `Bearer ${admin}`)
        .send({ name: `${name} 2` })
        .expect(200);

      await http()
        .delete(`/api/genres/${id}`)
        .set('Authorization', `Bearer ${admin}`)
        .expect(204);
    });

    it('returns 409 for a duplicate genre name', async () => {
      const name = `Dup Genre ${uniq()}`;
      const created = await http()
        .post('/api/genres')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name })
        .expect(201);

      const res = await http()
        .post('/api/genres')
        .set('Authorization', `Bearer ${admin}`)
        .send({ name })
        .expect(409);
      expect(res.body.message).toContain('already exists');

      await http()
        .delete(`/api/genres/${created.body.id}`)
        .set('Authorization', `Bearer ${admin}`)
        .expect(204);
    });

    it('returns 403 for a customer', () =>
      http()
        .post('/api/genres')
        .set('Authorization', `Bearer ${customer.token}`)
        .send({ name: 'Nope' })
        .expect(403));
  });
});
