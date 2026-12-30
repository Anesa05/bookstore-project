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

interface Cart {
  items: {
    id: number;
    quantity: number;
    lineTotal: number;
    notEnoughStock: boolean;
    book: { id: number; title: string };
  }[];
  count: number;
  subtotal: number;
}

describe('Cart (e2e)', () => {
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

  const createBook = async (price: number, stock: number) => {
    const res = await as(admin, http().post('/api/books'))
      .send({
        title: `Cart book ${tag} ${bookIds.length}`,
        isbn: randomIsbn13(),
        price,
        stock,
        authorId,
        genreId,
      })
      .expect(201);
    bookIds.push(res.body.id);
    return res.body.id as number;
  };
  const cartOf = async (token: string) =>
    (await as(token, http().get('/api/cart')).expect(200)).body as Cart;

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    alice = await createCustomer(app);
    bob = await createCustomer(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Cart Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Cart Genre ${tag}` })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    // Deleting the customers also deletes their cart items (CASCADE)
    await alice.cleanup();
    await bob.cleanup();
    for (const id of bookIds)
      await as(admin, http().delete(`/api/books/${id}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('needs a login', () => http().get('/api/cart').expect(401));

  it('starts empty', async () => {
    expect(await cartOf(alice.token)).toEqual({
      items: [],
      count: 0,
      subtotal: 0,
    });
  });

  it('adds books, merges the same book, and adds up the total in cents', async () => {
    const a = await createBook(0.1, 10);
    const b = await createBook(0.2, 10);
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: a })
      .expect(201);
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: a, quantity: 2 })
      .expect(201);
    const res = await as(alice.token, http().post('/api/cart'))
      .send({ bookId: b })
      .expect(201);
    const cart = res.body as Cart;
    expect(cart.items).toHaveLength(2);
    expect(cart.items[0]).toMatchObject({ quantity: 3, lineTotal: 0.3 });
    expect(cart.count).toBe(4);
    expect(cart.subtotal).toBe(0.5);
  });

  it('never allows more than the stock', async () => {
    const book = await createBook(5, 2);
    await as(bob.token, http().post('/api/cart'))
      .send({ bookId: book, quantity: 2 })
      .expect(201);
    const res = await as(bob.token, http().post('/api/cart'))
      .send({ bookId: book })
      .expect(409);
    expect(res.body.message).toContain('Only 2 copies');

    const item = (await cartOf(bob.token)).items.find(
      (i) => i.book.id === book,
    )!;
    await as(bob.token, http().patch(`/api/cart/${item.id}`))
      .send({ quantity: 3 })
      .expect(409);
    const ok = await as(bob.token, http().patch(`/api/cart/${item.id}`))
      .send({ quantity: 1 })
      .expect(200);
    expect(
      ok.body.items.find((i: { id: number }) => i.id === item.id).quantity,
    ).toBe(1);
  });

  it('counts every click when the same book is added several times at once', async () => {
    const carol = await createCustomer(app);
    const book = await createBook(5, 6);
    const add = () =>
      as(carol.token, http().post('/api/cart')).send({ bookId: book });
    const results = await Promise.all(Array.from({ length: 8 }, add));

    // 6 in stock: six clicks count, two are refused
    const statuses = results.map((r) => r.status);
    expect(statuses.filter((s) => s === 201)).toHaveLength(6);
    expect(statuses.filter((s) => s === 409)).toHaveLength(2);
    expect((await cartOf(carol.token)).count).toBe(6);
    await carol.cleanup();
  });

  it('allows at most 100 copies of one book, also when added in parts', async () => {
    const carol = await createCustomer(app);
    const book = await createBook(5, 500);
    const add = (quantity: number) =>
      as(carol.token, http().post('/api/cart')).send({
        bookId: book,
        quantity,
      });
    await add(100).expect(201);
    const res = await add(1).expect(409);
    expect(res.body.message).toContain('at most 100 copies');
    expect((await cartOf(carol.token)).count).toBe(100);
    await carol.cleanup();
  });

  it('refuses a book that is out of stock or does not exist', async () => {
    const book = await createBook(5, 0);
    const res = await as(alice.token, http().post('/api/cart'))
      .send({ bookId: book })
      .expect(409);
    expect(res.body.message).toContain('out of stock');
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: 999999999 })
      .expect(404);
  });

  it('flags a line when the stock drops below its quantity', async () => {
    const book = await createBook(5, 3);
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: book, quantity: 3 })
      .expect(201);
    await as(admin, http().post(`/api/admin/books/${book}/stock`))
      .send({ change: -2, reason: 'CORRECTION' })
      .expect(201);
    const line = (await cartOf(alice.token)).items.find(
      (i) => i.book.id === book,
    );
    expect(line?.notEnoughStock).toBe(true);
  });

  it("keeps carts apart: you can't change or see someone else's items", async () => {
    const bobItem = (await cartOf(bob.token)).items[0];
    await as(alice.token, http().patch(`/api/cart/${bobItem.id}`))
      .send({ quantity: 1 })
      .expect(404);
    await as(alice.token, http().delete(`/api/cart/${bobItem.id}`)).expect(404);
    const aliceBooks = (await cartOf(alice.token)).items.map((i) => i.book.id);
    expect(aliceBooks).not.toContain(bobItem.book.id);
  });

  it('removes an item', async () => {
    const before = await cartOf(bob.token);
    await as(
      bob.token,
      http().delete(`/api/cart/${before.items[0].id}`),
    ).expect(204);
    expect((await cartOf(bob.token)).items).toHaveLength(
      before.items.length - 1,
    );
  });

  it('validates quantities', async () => {
    const book = bookIds[0];
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: book, quantity: 0 })
      .expect(400);
    await as(alice.token, http().post('/api/cart'))
      .send({ bookId: book, quantity: 1.5 })
      .expect(400);
  });
});
