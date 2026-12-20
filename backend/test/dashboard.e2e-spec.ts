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

interface Stats {
  sales: Record<'allTime' | 'last30Days', { total: number; orders: number }>;
  byChannel: Record<'ONLINE' | 'IN_STORE', { total: number; orders: number }>;
  daily: { date: string; total: number; orders: number }[];
  topBooks: { bookId: number; copies: number; revenue: number }[];
  waiting: { pending: number; readyForPickup: number };
  lowStock: number;
}

const round = (n: number) => Math.round(n * 100) / 100;

describe('Admin dashboard (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let customer: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  let bookId: number;
  const tag = uniq();
  const orderIds: number[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);
  const stats = async () =>
    (await as(admin, http().get('/api/admin/dashboard')).expect(200))
      .body as Stats;
  const buyOnline = async (quantity: number) => {
    await as(customer.token, http().post('/api/cart'))
      .send({ bookId, quantity })
      .expect(201);
    const res = await as(customer.token, http().post('/api/orders'))
      .send({
        fulfillment: 'PICKUP',
        payment: {
          cardNumber: '4242424242424242',
          expiry: '12/30',
          cvc: '123',
          nameOnCard: 'T',
        },
      })
      .expect(201);
    orderIds.push(res.body.id);
    return res.body.id as number;
  };

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Dash Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Dash Genre ${tag}` })
        .expect(201)
    ).body.id;
    bookId = (
      await as(admin, http().post('/api/books'))
        .send({
          title: `Dash book ${tag}`,
          isbn: randomIsbn13(),
          price: 2.5,
          stock: 500,
          authorId,
          genreId,
        })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    await app
      .get(DataSource)
      .getRepository(Order)
      .delete({ id: In(orderIds) });
    await customer.cleanup();
    await as(admin, http().delete(`/api/books/${bookId}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('is for admins only', async () => {
    await http().get('/api/admin/dashboard').expect(401);
    await as(customer.token, http().get('/api/admin/dashboard')).expect(403);
  });

  it('adds up sales by channel and day, and leaves cancelled orders out', async () => {
    const before = await stats();
    expect(before.daily).toHaveLength(30);

    await buyOnline(100); // €250, stays pending
    const cancelled = await buyOnline(40); // €100, then cancelled
    await as(admin, http().patch(`/api/admin/orders/${cancelled}`))
      .send({ status: 'CANCELLED' })
      .expect(200);
    const sale = await as(admin, http().post('/api/admin/sales'))
      .send({ items: [{ bookId, quantity: 20 }], paymentMethod: 'CASH' })
      .expect(201); // €50
    orderIds.push(sale.body.id);

    const after = await stats();
    expect(round(after.sales.allTime.total - before.sales.allTime.total)).toBe(
      300,
    );
    expect(after.sales.allTime.orders - before.sales.allTime.orders).toBe(2);
    expect(
      round(after.sales.last30Days.total - before.sales.last30Days.total),
    ).toBe(300);
    expect(
      round(after.byChannel.ONLINE.total - before.byChannel.ONLINE.total),
    ).toBe(250);
    expect(
      round(after.byChannel.IN_STORE.total - before.byChannel.IN_STORE.total),
    ).toBe(50);
    expect(after.waiting.pending - before.waiting.pending).toBe(1);

    const today = (s: Stats) => s.daily[s.daily.length - 1];
    expect(round(today(after).total - today(before).total)).toBe(300);
    expect(today(after).orders - today(before).orders).toBe(2);

    // 120 copies sold (the cancelled 40 don't count): the clear best-seller
    expect(after.topBooks[0]).toMatchObject({
      bookId,
      copies: 120,
      revenue: 300,
    });
    expect(after.topBooks.length).toBeLessThanOrEqual(5);
  });

  it('counts books under their low-stock level', async () => {
    const s = await stats();
    const low = await as(
      admin,
      http().get('/api/admin/books/low-stock'),
    ).expect(200);
    expect(s.lowStock).toBe(low.body.length);
  });
});
