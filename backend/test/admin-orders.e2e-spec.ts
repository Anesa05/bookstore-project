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

const CARD = {
  cardNumber: '4242424242424242',
  expiry: '12/30',
  cvc: '123',
  nameOnCard: 'Test',
};
const ADDRESS = {
  fullName: 'Ana Reader',
  street: '1 Book Street',
  city: 'Prishtina',
  postalCode: '10000',
  country: 'Kosovo',
};

describe('Admin orders (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let customer: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  let bookId: number;
  const tag = uniq();
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);
  const stock = async () =>
    (await http().get(`/api/books/${bookId}`)).body.stock as number;
  const placeOrder = async (fulfillment: 'DELIVERY' | 'PICKUP', qty = 1) => {
    await as(customer.token, http().post('/api/cart'))
      .send({ bookId, quantity: qty })
      .expect(201);
    const res = await as(customer.token, http().post('/api/orders'))
      .send({
        fulfillment,
        shippingAddress: fulfillment === 'DELIVERY' ? ADDRESS : undefined,
        payment: CARD,
      })
      .expect(201);
    return res.body.id as number;
  };
  const setStatus = (id: number, status: string) =>
    as(admin, http().patch(`/api/admin/orders/${id}`)).send({ status });

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `AO Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `AO Genre ${tag}` })
        .expect(201)
    ).body.id;
    bookId = (
      await as(admin, http().post('/api/books'))
        .send({
          title: `AO book ${tag}`,
          isbn: randomIsbn13(),
          price: 10,
          stock: 20,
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
      .delete({ userId: In([customer.user.id]) });
    await customer.cleanup();
    await as(admin, http().delete(`/api/books/${bookId}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('is for admins only', async () => {
    await http().get('/api/admin/orders').expect(401);
    await as(customer.token, http().get('/api/admin/orders')).expect(403);
    await as(customer.token, http().patch('/api/admin/orders/1'))
      .send({ status: 'SHIPPED' })
      .expect(403);
  });

  it('walks a delivery order through pending → shipped → delivered', async () => {
    const id = await placeOrder('DELIVERY');
    const first = await as(admin, http().get(`/api/admin/orders/${id}`)).expect(
      200,
    );
    expect(first.body).toMatchObject({
      status: 'PENDING',
      nextStatuses: ['SHIPPED', 'CANCELLED'],
      customer: { id: customer.user.id, email: customer.user.email },
    });

    await setStatus(id, 'DELIVERED').expect(400); // can't skip a step
    await setStatus(id, 'READY_FOR_PICKUP').expect(400); // wrong flow
    expect(
      (await setStatus(id, 'SHIPPED').expect(200)).body.nextStatuses,
    ).toEqual(['DELIVERED']);
    await setStatus(id, 'CANCELLED').expect(400); // already shipped
    const done = await setStatus(id, 'DELIVERED').expect(200);
    expect(done.body).toMatchObject({ status: 'DELIVERED', nextStatuses: [] });
    await setStatus(id, 'SHIPPED').expect(400); // no going back

    // The customer sees the new status
    const mine = await as(
      customer.token,
      http().get(`/api/orders/${id}`),
    ).expect(200);
    expect(mine.body.status).toBe('DELIVERED');
  });

  it('walks a pickup order through ready for pickup → picked up', async () => {
    const id = await placeOrder('PICKUP');
    await setStatus(id, 'SHIPPED').expect(400);
    await setStatus(id, 'READY_FOR_PICKUP').expect(200);
    const res = await setStatus(id, 'PICKED_UP').expect(200);
    expect(res.body.status).toBe('PICKED_UP');
  });

  it('cancelling puts the stock back once, with a RETURN movement', async () => {
    const before = await stock();
    const id = await placeOrder('PICKUP', 3);
    expect(await stock()).toBe(before - 3);

    // Two admins press Cancel at the same moment: only one wins
    const results = await Promise.all([
      setStatus(id, 'CANCELLED'),
      setStatus(id, 'CANCELLED'),
    ]);
    const codes = results.map((r) => r.status).sort((a, b) => a - b);
    expect(codes[0]).toBe(200);
    expect([400, 409]).toContain(codes[1]);
    expect(await stock()).toBe(before);

    const history = await as(
      admin,
      http().get(`/api/admin/books/${bookId}/stock-movements`),
    ).expect(200);
    const returns = history.body.filter(
      (m: { note: string }) => m.note === `Order #${id} cancelled`,
    );
    expect(returns).toHaveLength(1);
    expect(returns[0]).toMatchObject({ reason: 'RETURN', change: 3 });
    await setStatus(id, 'PENDING').expect(400);
  });

  it('can cancel a pickup order that was never collected', async () => {
    const id = await placeOrder('PICKUP');
    await setStatus(id, 'READY_FOR_PICKUP').expect(200);
    await setStatus(id, 'CANCELLED').expect(200);
  });

  it('lists orders newest first, with filters and search', async () => {
    const all = await as(
      admin,
      http().get('/api/admin/orders?pageSize=100'),
    ).expect(200);
    expect(all.body.total).toBeGreaterThanOrEqual(4);
    const ids = all.body.items.map((o: { id: number }) => o.id);
    // Newest first by date (not by id: sample orders can be backdated)
    const times = all.body.items.map((o: { createdAt: string }) =>
      new Date(o.createdAt).getTime(),
    );
    expect([...times].sort((x, y) => y - x)).toEqual(times);

    const cancelled = await as(
      admin,
      http().get('/api/admin/orders?status=CANCELLED&pageSize=100'),
    ).expect(200);
    expect(
      cancelled.body.items.every(
        (o: { status: string }) => o.status === 'CANCELLED',
      ),
    ).toBe(true);

    const byEmail = await as(
      admin,
      http().get(
        `/api/admin/orders?search=${encodeURIComponent(customer.user.email)}`,
      ),
    ).expect(200);
    expect(byEmail.body.total).toBe(4);
    expect(byEmail.body.items[0].items[0]).toMatchObject({
      bookId,
      title: `AO book ${tag}`,
    });

    const byId = await as(
      admin,
      http().get(`/api/admin/orders?search=%23${ids[0]}`),
    ).expect(200);
    expect(byId.body.items.map((o: { id: number }) => o.id)).toEqual([ids[0]]);

    const paged = await as(
      admin,
      http().get(
        `/api/admin/orders?search=${encodeURIComponent(customer.user.email)}&pageSize=3&page=2`,
      ),
    ).expect(200);
    expect(paged.body.items).toHaveLength(1);

    await as(admin, http().get('/api/admin/orders?status=NOPE')).expect(400);
  });

  it('answers 404 for a missing order', async () => {
    await as(admin, http().get('/api/admin/orders/999999999')).expect(404);
    await setStatus(999999999, 'SHIPPED').expect(404);
  });
});
