import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource, In } from 'typeorm';
import { Order } from '../src/orders/order.entity.js';
import {
  adminToken,
  createCustomer,
  createTestApp,
  randomIsbn13,
  uniq,
} from './helpers.js';

describe('Walk-in sales (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let customer: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  const tag = uniq();
  const bookIds: number[] = [];
  const saleIds: number[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);
  const stockOf = async (id: number) =>
    (await http().get(`/api/books/${id}`)).body.stock as number;
  const createBook = async (price: number, stock: number) => {
    const res = await as(admin, http().post('/api/books'))
      .send({
        title: `Sale book ${tag} ${bookIds.length}`,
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
  const sell = (body: Record<string, unknown>) =>
    as(admin, http().post('/api/admin/sales')).send(body);

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Sale Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Sale Genre ${tag}` })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    if (saleIds.length) {
      await app
        .get(DataSource)
        .getRepository(Order)
        .delete({ id: In(saleIds) });
    }
    await customer.cleanup();
    for (const id of bookIds)
      await as(admin, http().delete(`/api/books/${id}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('is for staff only', async () => {
    await http().post('/api/admin/sales').send({}).expect(401);
    await as(customer.token, http().post('/api/admin/sales'))
      .send({})
      .expect(403);
  });

  it('rings up a sale: a completed in-store order, stock down, SALE movements by staff', async () => {
    const a = await createBook(9.99, 5);
    const b = await createBook(0.1, 10);
    const res = await sell({
      items: [
        { bookId: a, quantity: 1 },
        { bookId: b, quantity: 2 },
        { bookId: a, quantity: 1 }, // the same book again: merged
      ],
      paymentMethod: 'CASH',
      // A price in the request is ignored: prices come from the database
      total: 0.01,
    }).expect(201);
    saleIds.push(res.body.id);

    expect(res.body).toMatchObject({
      channel: 'IN_STORE',
      status: 'COMPLETED',
      customer: null,
      shippingAddress: null,
      paymentBrand: 'CASH',
      paymentLast4: null,
      total: 20.18,
      nextStatuses: [],
    });
    expect(res.body.items).toHaveLength(2);
    expect(
      res.body.items.find((i: { bookId: number }) => i.bookId === a),
    ).toMatchObject({ quantity: 2, unitPrice: 9.99 });

    expect(await stockOf(a)).toBe(3);
    expect(await stockOf(b)).toBe(8);
    const history = await as(
      admin,
      http().get(`/api/admin/books/${a}/stock-movements`),
    ).expect(200);
    expect(history.body[0]).toMatchObject({
      reason: 'SALE',
      change: -2,
      note: `Walk-in sale #${res.body.id}`,
      user: { name: expect.any(String) },
    });
  });

  it('saves nothing if one book has too few copies', async () => {
    const plenty = await createBook(5, 10);
    const scarce = await createBook(5, 1);
    const res = await sell({
      items: [
        { bookId: plenty, quantity: 3 },
        { bookId: scarce, quantity: 2 },
      ],
      paymentMethod: 'CARD',
    }).expect(409);
    expect(res.body.message).toContain('Not enough stock');
    expect(await stockOf(plenty)).toBe(10); // rolled back
    expect(await stockOf(scarce)).toBe(1);
  });

  it('validates the basket', async () => {
    await sell({ items: [], paymentMethod: 'CASH' }).expect(400);
    await sell({
      items: [{ bookId: bookIds[0], quantity: 0 }],
      paymentMethod: 'CASH',
    }).expect(400);
    await sell({
      items: [{ bookId: bookIds[0], quantity: 1 }],
      paymentMethod: 'BITCOIN',
    }).expect(400);
    const res = await sell({
      items: [{ bookId: 999999999, quantity: 1 }],
      paymentMethod: 'CASH',
    }).expect(404);
    expect(res.body.message).toContain('999999999');
  });

  it('shows up under in-store orders and can never change status', async () => {
    const list = await as(
      admin,
      http().get('/api/admin/orders?channel=IN_STORE&pageSize=100'),
    ).expect(200);
    expect(list.body.items.map((o: { id: number }) => o.id)).toContain(
      saleIds[0],
    );
    expect(
      list.body.items.every(
        (o: { channel: string }) => o.channel === 'IN_STORE',
      ),
    ).toBe(true);
    await as(admin, http().patch(`/api/admin/orders/${saleIds[0]}`))
      .send({ status: 'CANCELLED' })
      .expect(400);
  });
});
