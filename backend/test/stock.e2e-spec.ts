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

interface Movement {
  change: number;
  stockAfter: number;
  reason: string;
  note: string | null;
  user: { id: number; name: string } | null;
}

describe('Stock history (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let customer: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  const tag = uniq();
  const bookIds: number[] = [];
  const http = () => request(app.getHttpServer());
  const asAdmin = (req: request.Test) =>
    req.set('Authorization', `Bearer ${admin}`);

  const createBook = async (stock?: number, lowStockThreshold?: number) => {
    const res = await asAdmin(http().post('/api/books'))
      .send({
        title: `Stock test ${tag}`,
        isbn: randomIsbn13(),
        price: 10,
        authorId,
        genreId,
        stock,
        lowStockThreshold,
      })
      .expect(201);
    bookIds.push(res.body.id);
    return res.body as { id: number; stock: number };
  };
  const logChange = (bookId: number, body: Record<string, unknown>) =>
    asAdmin(http().post(`/api/admin/books/${bookId}/stock`)).send(body);
  const history = async (bookId: number) =>
    (
      await asAdmin(
        http().get(`/api/admin/books/${bookId}/stock-movements`),
      ).expect(200)
    ).body as Movement[];
  const stockOf = async (bookId: number) =>
    (await http().get(`/api/books/${bookId}`).expect(200)).body.stock as number;

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
    authorId = (
      await asAdmin(http().post('/api/authors'))
        .send({ name: `Stock Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await asAdmin(http().post('/api/genres'))
        .send({ name: `Stock Genre ${tag}` })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    for (const id of bookIds) {
      await asAdmin(http().delete(`/api/books/${id}`));
    }
    await asAdmin(http().delete(`/api/authors/${authorId}`));
    await asAdmin(http().delete(`/api/genres/${genreId}`));
    await customer.cleanup();
    await app.close();
  });

  it('logs the first stock of a new book as a DELIVERY by the admin', async () => {
    const book = await createBook(7);
    expect(book.stock).toBe(7);
    const rows = await history(book.id);
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      change: 7,
      stockAfter: 7,
      reason: 'DELIVERY',
      note: 'Initial stock',
      user: { name: 'Admin' },
    });
  });

  it('writes no movement for a book created with no stock', async () => {
    const book = await createBook();
    expect(await history(book.id)).toEqual([]);
  });

  it('logs deliveries and corrections, newest first, with a running total', async () => {
    const book = await createBook(5);
    const res = await logChange(book.id, {
      change: 10,
      reason: 'DELIVERY',
      note: 'Box from the publisher',
    }).expect(201);
    expect(res.body.stock).toBe(15);
    expect(res.body.movement).toMatchObject({
      change: 10,
      stockAfter: 15,
      user: { name: 'Admin' },
    });

    await logChange(book.id, {
      change: -2,
      reason: 'CORRECTION',
      note: 'Two damaged copies',
    }).expect(201);
    await logChange(book.id, { change: 1, reason: 'RETURN' }).expect(201);

    expect(await stockOf(book.id)).toBe(14);
    const rows = await history(book.id);
    expect(rows.map((r) => [r.reason, r.change, r.stockAfter])).toEqual([
      ['RETURN', 1, 14],
      ['CORRECTION', -2, 13],
      ['DELIVERY', 10, 15],
      ['DELIVERY', 5, 5],
    ]);
    // The history always adds up to the current stock
    expect(rows.reduce((sum, r) => sum + r.change, 0)).toBe(14);
  });

  it('never lets stock go below 0, and changes nothing when it refuses', async () => {
    const book = await createBook(3);
    const res = await logChange(book.id, {
      change: -4,
      reason: 'CORRECTION',
    }).expect(409);
    expect(res.body.message).toContain('Not enough stock');
    expect(await stockOf(book.id)).toBe(3);
    expect(await history(book.id)).toHaveLength(1);

    await logChange(book.id, { change: -3, reason: 'CORRECTION' }).expect(201);
    expect(await stockOf(book.id)).toBe(0);
  });

  it('sells the last copy only once when two requests race', async () => {
    const book = await createBook(1);
    const results = await Promise.all([
      logChange(book.id, { change: -1, reason: 'CORRECTION' }),
      logChange(book.id, { change: -1, reason: 'CORRECTION' }),
    ]);
    expect(results.map((r) => r.status).sort((a, b) => a - b)).toEqual([
      201, 409,
    ]);
    expect(await stockOf(book.id)).toBe(0);
  });

  it('validates the change and the reason', async () => {
    const book = await createBook(5);
    await logChange(book.id, { change: 0, reason: 'CORRECTION' }).expect(400);
    await logChange(book.id, { change: 1.5, reason: 'DELIVERY' }).expect(400);
    await logChange(book.id, { change: -1, reason: 'DELIVERY' }).expect(400);
    await logChange(book.id, { change: -1, reason: 'RETURN' }).expect(400);
    // Sales come from orders, not from this form
    await logChange(book.id, { change: -1, reason: 'SALE' }).expect(400);
    await logChange(book.id, { change: 1, reason: 'GIFT' }).expect(400);
    expect(await history(book.id)).toHaveLength(1);
  });

  it('returns 404 for a book that does not exist', async () => {
    await logChange(999999999, { change: 1, reason: 'DELIVERY' }).expect(404);
    await asAdmin(
      http().get('/api/admin/books/999999999/stock-movements'),
    ).expect(404);
  });

  it('lists books below their low-stock level', async () => {
    const low = await createBook(2); // default level is 5
    const fine = await createBook(8);
    const custom = await createBook(8, 10); // its own level is 10

    const ids = async () =>
      (
        (await asAdmin(http().get('/api/admin/books/low-stock')).expect(200))
          .body as { id: number; stock: number }[]
      ).map((b) => b.id);

    let list = await ids();
    expect(list).toContain(low.id);
    expect(list).toContain(custom.id);
    expect(list).not.toContain(fine.id);

    await logChange(low.id, { change: 10, reason: 'DELIVERY' }).expect(201);
    list = await ids();
    expect(list).not.toContain(low.id);
  });

  it('is for admins only', async () => {
    await http().get('/api/admin/books/low-stock').expect(401);
    await http()
      .post(`/api/admin/books/${bookIds[0]}/stock`)
      .set('Authorization', `Bearer ${customer.token}`)
      .send({ change: 100, reason: 'DELIVERY' })
      .expect(403);
  });
});
