import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import {
  adminToken,
  createCustomer,
  createTestApp,
  randomIsbn13,
  uniq,
} from './helpers.js';

interface Wishlist {
  items: { addedAt: string; book: { id: number; title: string } }[];
  bookIds: number[];
}

describe('Wishlist (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let alice: Awaited<ReturnType<typeof createCustomer>>;
  let bob: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  const tag = uniq();
  const bookIds: number[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);

  const createBook = async () => {
    const res = await as(admin, http().post('/api/books'))
      .send({
        title: `Wish book ${tag} ${bookIds.length}`,
        isbn: randomIsbn13(),
        price: 9.99,
        stock: 3,
        authorId,
        genreId,
      })
      .expect(201);
    bookIds.push(res.body.id);
    return res.body.id as number;
  };
  const wishlistOf = async (token: string) =>
    (await as(token, http().get('/api/wishlist')).expect(200)).body as Wishlist;

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    alice = await createCustomer(app);
    bob = await createCustomer(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Wish Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Wish Genre ${tag}` })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await alice.cleanup();
    await bob.cleanup();
    for (const id of bookIds)
      await as(admin, http().delete(`/api/books/${id}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('needs a login', async () => {
    await http().get('/api/wishlist').expect(401);
    await http().put('/api/wishlist/1').expect(401);
  });

  it('saves books, newest first, with the book details', async () => {
    const first = await createBook();
    const second = await createBook();
    await as(alice.token, http().put(`/api/wishlist/${first}`)).expect(204);
    await new Promise((r) => setTimeout(r, 20));
    await as(alice.token, http().put(`/api/wishlist/${second}`)).expect(204);

    const list = await wishlistOf(alice.token);
    expect(list.bookIds).toEqual([second, first]);
    expect(list.items[0].book.title).toBe(`Wish book ${tag} 1`);
  });

  it('is idempotent: saving twice or removing twice is fine', async () => {
    const id = await createBook();
    await as(alice.token, http().put(`/api/wishlist/${id}`)).expect(204);
    await as(alice.token, http().put(`/api/wishlist/${id}`)).expect(204);
    expect(
      (await wishlistOf(alice.token)).bookIds.filter((b) => b === id),
    ).toHaveLength(1);

    await as(alice.token, http().delete(`/api/wishlist/${id}`)).expect(204);
    await as(alice.token, http().delete(`/api/wishlist/${id}`)).expect(204);
    expect((await wishlistOf(alice.token)).bookIds).not.toContain(id);
  });

  it('two saves of the same book at once never fail', async () => {
    const id = await createBook();
    const results = await Promise.all(
      [1, 2, 3].map(() => as(bob.token, http().put(`/api/wishlist/${id}`))),
    );
    expect(results.map((r) => r.status)).toEqual([204, 204, 204]);
    expect(
      (await wishlistOf(bob.token)).bookIds.filter((b) => b === id),
    ).toHaveLength(1);
  });

  it('each user sees only their own wishlist', async () => {
    const aliceIds = (await wishlistOf(alice.token)).bookIds;
    const bobIds = (await wishlistOf(bob.token)).bookIds;
    expect(aliceIds.some((id) => bobIds.includes(id))).toBe(false);
  });

  it('answers 404 for a book that does not exist', async () => {
    await as(alice.token, http().put('/api/wishlist/99999999')).expect(404);
    await as(alice.token, http().put('/api/wishlist/abc')).expect(400);
  });

  it('a deleted book disappears from wishlists', async () => {
    const id = await createBook();
    await as(alice.token, http().put(`/api/wishlist/${id}`)).expect(204);
    await as(admin, http().delete(`/api/books/${id}`)).expect(204);
    expect((await wishlistOf(alice.token)).bookIds).not.toContain(id);
  });
});
