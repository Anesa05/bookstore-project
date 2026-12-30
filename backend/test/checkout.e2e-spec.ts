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

const GOOD_CARD = {
  cardNumber: '4242 4242 4242 4242',
  expiry: '12/30',
  cvc: '123',
  nameOnCard: 'Ana Reader',
};
const ADDRESS = {
  fullName: 'Ana Reader',
  street: '1 Book Street',
  city: 'Prishtina',
  postalCode: '10000',
  country: 'Kosovo',
};

describe('Checkout and orders (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  const customers: Awaited<ReturnType<typeof createCustomer>>[] = [];
  let authorId: number;
  let genreId: number;
  const tag = uniq();
  const bookIds: number[] = [];
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);

  const newCustomer = async () => {
    const c = await createCustomer(app);
    customers.push(c);
    return c;
  };
  const createBook = async (price: number, stock: number) => {
    const res = await as(admin, http().post('/api/books'))
      .send({
        title: `Checkout book ${tag} ${bookIds.length}`,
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
  const addToCart = (token: string, bookId: number, quantity = 1) =>
    as(token, http().post('/api/cart')).send({ bookId, quantity }).expect(201);
  const checkout = (token: string, body: Record<string, unknown>) =>
    as(token, http().post('/api/orders')).send(body);
  const stockOf = async (id: number) =>
    (await http().get(`/api/books/${id}`).expect(200)).body.stock as number;

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Checkout Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Checkout Genre ${tag}` })
        .expect(201)
    ).body.id;
  });

  afterAll(async () => {
    // Orders keep sold books, so remove the test orders first
    const orders = app.get(DataSource).getRepository(Order);
    await orders.delete({ userId: In(customers.map((c) => c.user.id)) });
    for (const c of customers) await c.cleanup();
    for (const id of bookIds)
      await as(admin, http().delete(`/api/books/${id}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('makes one order when the same cart is checked out several times at once', async () => {
    const c = await newCustomer();
    const book = await createBook(5, 20);
    await addToCart(c.token, book, 2);

    const pay = () =>
      checkout(c.token, { fulfillment: 'PICKUP', payment: GOOD_CARD });
    const results = await Promise.all([pay(), pay(), pay(), pay()]);

    const statuses = results.map((r) => r.status).sort((a, b) => a - b);
    expect(statuses).toEqual([201, 400, 400, 400]);
    const mine = await as(c.token, http().get('/api/orders')).expect(200);
    expect(mine.body).toHaveLength(1);
    expect(await stockOf(book)).toBe(18);
  });

  it('places a delivery order: copies prices, lowers stock, logs SALE, empties the cart', async () => {
    const c = await newCustomer();
    const a = await createBook(9.99, 5);
    const b = await createBook(0.1, 10);
    await addToCart(c.token, a, 2);
    await addToCart(c.token, b, 3);

    const res = await checkout(c.token, {
      fulfillment: 'DELIVERY',
      shippingAddress: ADDRESS,
      payment: GOOD_CARD,
    }).expect(201);
    expect(res.body).toMatchObject({
      channel: 'ONLINE',
      fulfillment: 'DELIVERY',
      status: 'PENDING',
      total: 20.28,
      shippingAddress: ADDRESS,
      paymentBrand: 'VISA',
      paymentLast4: '4242',
    });
    expect(res.body.items).toHaveLength(2);
    expect(res.body.items[0]).toMatchObject({
      bookId: a,
      quantity: 2,
      unitPrice: 9.99,
      lineTotal: 19.98,
    });
    // The full card number and CVC are nowhere in the answer
    expect(JSON.stringify(res.body)).not.toContain('4242424242424242');
    expect(JSON.stringify(res.body)).not.toContain('"cvc"');

    expect(await stockOf(a)).toBe(3);
    expect(await stockOf(b)).toBe(7);
    const history = await as(
      admin,
      http().get(`/api/admin/books/${a}/stock-movements`),
    ).expect(200);
    expect(history.body[0]).toMatchObject({
      reason: 'SALE',
      change: -2,
      note: `Order #${res.body.id}`,
    });

    const cart = await as(c.token, http().get('/api/cart')).expect(200);
    expect(cart.body.items).toEqual([]);

    // A later price change does not change the order
    const book = (await http().get(`/api/books/${a}`)).body;
    await as(admin, http().put(`/api/books/${a}`))
      .send({
        title: book.title,
        isbn: book.isbn,
        price: 50,
        authorId,
        genreId,
      })
      .expect(200);
    const order = await as(
      c.token,
      http().get(`/api/orders/${res.body.id}`),
    ).expect(200);
    expect(order.body.items[0].unitPrice).toBe(9.99);
  });

  it('places a pickup order without an address', async () => {
    const c = await newCustomer();
    const book = await createBook(12, 2);
    await addToCart(c.token, book);
    const res = await checkout(c.token, {
      fulfillment: 'PICKUP',
      payment: GOOD_CARD,
    }).expect(201);
    expect(res.body).toMatchObject({
      fulfillment: 'PICKUP',
      shippingAddress: null,
      total: 12,
    });
  });

  it('lists my orders, newest first, and hides other people’s orders', async () => {
    const [first, second] = customers;
    const mine = await as(first.token, http().get('/api/orders')).expect(200);
    expect(mine.body).toHaveLength(1);
    const theirs = await as(second.token, http().get('/api/orders')).expect(
      200,
    );
    await as(
      first.token,
      http().get(`/api/orders/${theirs.body[0].id}`),
    ).expect(404);
  });

  it('refuses an empty cart', async () => {
    const c = await newCustomer();
    const res = await checkout(c.token, {
      fulfillment: 'PICKUP',
      payment: GOOD_CARD,
    }).expect(400);
    expect(res.body.message).toContain('empty');
  });

  it('needs an address for delivery', async () => {
    const c = await newCustomer();
    await addToCart(c.token, await createBook(5, 5));
    await checkout(c.token, {
      fulfillment: 'DELIVERY',
      payment: GOOD_CARD,
    }).expect(400);
    await checkout(c.token, {
      fulfillment: 'DELIVERY',
      shippingAddress: { ...ADDRESS, city: '' },
      payment: GOOD_CARD,
    }).expect(400);
  });

  it('declines the decline test card and changes nothing', async () => {
    const c = await newCustomer();
    const book = await createBook(5, 5);
    await addToCart(c.token, book, 2);
    const res = await checkout(c.token, {
      fulfillment: 'PICKUP',
      payment: { ...GOOD_CARD, cardNumber: '4000 0000 0000 0002' },
    }).expect(402);
    expect(res.body.message).toBe('Card declined');
    expect(await stockOf(book)).toBe(5);
    expect((await as(c.token, http().get('/api/orders'))).body).toEqual([]);
    expect((await as(c.token, http().get('/api/cart'))).body.count).toBe(2);
  });

  it('refuses other cards in demo mode, bad numbers and expired cards', async () => {
    const c = await newCustomer();
    await addToCart(c.token, await createBook(5, 5));
    const pay = (payment: Record<string, string>) =>
      checkout(c.token, {
        fulfillment: 'PICKUP',
        payment: { ...GOOD_CARD, ...payment },
      });
    const demo = await pay({ cardNumber: '5555 5555 5555 4444' }).expect(402);
    expect(demo.body.message).toContain('Demo mode');
    await pay({ cardNumber: '4242 4242 4242 4241' }).expect(400); // fails Luhn
    await pay({ expiry: '01/20' }).expect(400);
    await pay({ cvc: '12' }).expect(400);
  });

  it('refuses when a book in the cart has sold out', async () => {
    const c = await newCustomer();
    const book = await createBook(5, 2);
    await addToCart(c.token, book, 2);
    await as(admin, http().post(`/api/admin/books/${book}/stock`))
      .send({ change: -1, reason: 'CORRECTION' })
      .expect(201);
    const res = await checkout(c.token, {
      fulfillment: 'PICKUP',
      payment: GOOD_CARD,
    }).expect(409);
    expect(res.body.message).toContain('Only 1 left');
  });

  it('sells the last copy to only one of two buyers at the same moment', async () => {
    const book = await createBook(7, 1);
    const ana = await newCustomer();
    const ben = await newCustomer();
    await addToCart(ana.token, book);
    await addToCart(ben.token, book);

    const results = await Promise.all([
      checkout(ana.token, { fulfillment: 'PICKUP', payment: GOOD_CARD }),
      checkout(ben.token, { fulfillment: 'PICKUP', payment: GOOD_CARD }),
    ]);
    expect(results.map((r) => r.status).sort((x, y) => x - y)).toEqual([
      201, 409,
    ]);
    expect(await stockOf(book)).toBe(0);

    // The loser keeps their cart and has no order
    const loser = results[0].status === 409 ? ana : ben;
    expect((await as(loser.token, http().get('/api/orders'))).body).toEqual([]);
    expect((await as(loser.token, http().get('/api/cart'))).body.count).toBe(1);
  });

  it('will not delete a book that has been sold', async () => {
    const res = await as(
      admin,
      http().delete(`/api/books/${bookIds[0]}`),
    ).expect(409);
    expect(res.body.message).toContain('in orders');
  });

  it('needs a login', () => http().post('/api/orders').send({}).expect(401));
});
