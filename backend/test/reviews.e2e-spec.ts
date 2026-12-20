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

describe('Reviews (e2e)', () => {
  let app: INestApplication<App>;
  let admin: string;
  let ana: Awaited<ReturnType<typeof createCustomer>>;
  let ben: Awaited<ReturnType<typeof createCustomer>>;
  let cal: Awaited<ReturnType<typeof createCustomer>>;
  let authorId: number;
  let genreId: number;
  let bookId: number;
  const tag = uniq();
  const http = () => request(app.getHttpServer());
  const as = (token: string, req: request.Test) =>
    req.set('Authorization', `Bearer ${token}`);
  const review = (token: string, body: Record<string, unknown>) =>
    as(token, http().post(`/api/books/${bookId}/reviews`)).send(body);

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    [ana, ben, cal] = await Promise.all([
      createCustomer(app),
      createCustomer(app),
      createCustomer(app),
    ]);
    authorId = (
      await as(admin, http().post('/api/authors'))
        .send({ name: `Review Author ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await as(admin, http().post('/api/genres'))
        .send({ name: `Review Genre ${tag}` })
        .expect(201)
    ).body.id;
    bookId = (
      await as(admin, http().post('/api/books'))
        .send({
          title: `Review book ${tag}`,
          isbn: randomIsbn13(),
          price: 10,
          stock: 5,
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
      .delete({ userId: In([ana.user.id]) });
    // Deleting the users or the book also deletes their reviews (CASCADE)
    await Promise.all([ana.cleanup(), ben.cleanup(), cal.cleanup()]);
    await as(admin, http().delete(`/api/books/${bookId}`));
    await as(admin, http().delete(`/api/authors/${authorId}`));
    await as(admin, http().delete(`/api/genres/${genreId}`));
    await app.close();
  });

  it('starts with no reviews and no average', async () => {
    const res = await http().get(`/api/books/${bookId}/reviews`).expect(200);
    expect(res.body).toEqual({
      average: null,
      count: 0,
      breakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      items: [],
    });
  });

  it('lets customers review, marks real buyers, and works out the average', async () => {
    // Ana buys the book first
    await as(ana.token, http().post('/api/cart')).send({ bookId }).expect(201);
    await as(ana.token, http().post('/api/orders'))
      .send({
        fulfillment: 'PICKUP',
        payment: {
          cardNumber: '4242424242424242',
          expiry: '12/30',
          cvc: '123',
          nameOnCard: 'Ana',
        },
      })
      .expect(201);

    const mine = await review(ana.token, {
      rating: 5,
      comment: '  Loved it  ',
    }).expect(201);
    expect(mine.body).toMatchObject({
      rating: 5,
      comment: 'Loved it',
      verifiedPurchase: true,
      user: { id: ana.user.id, name: ana.user.name },
    });
    const bens = await review(ben.token, { rating: 4, comment: '   ' }).expect(
      201,
    );
    expect(bens.body).toMatchObject({ comment: null, verifiedPurchase: false });
    await review(cal.token, { rating: 4 }).expect(201);

    const res = await http().get(`/api/books/${bookId}/reviews`).expect(200);
    expect(res.body).toMatchObject({
      average: 4.3, // (5 + 4 + 4) / 3 = 4.33
      count: 3,
      breakdown: { 1: 0, 2: 0, 3: 0, 4: 2, 5: 1 },
    });
    // Newest first
    expect(
      res.body.items.map((r: { user: { id: number } }) => r.user.id),
    ).toEqual([cal.user.id, ben.user.id, ana.user.id]);
    // The password hash is never in the answer
    expect(JSON.stringify(res.body)).not.toContain('password');
  });

  it('allows one review per user per book, even for two requests at once', async () => {
    const res = await review(ana.token, { rating: 1 }).expect(409);
    expect(res.body.message).toBe('You have already reviewed this book');

    const fresh = await createCustomer(app);
    try {
      const both = await Promise.all([
        review(fresh.token, { rating: 3 }),
        review(fresh.token, { rating: 2 }),
      ]);
      expect(both.map((r) => r.status).sort((a, b) => a - b)).toEqual([
        201, 409,
      ]);
    } finally {
      await fresh.cleanup();
    }
  });

  it('checks the rating and comment', async () => {
    const fresh = await createCustomer(app);
    try {
      await review(fresh.token, { rating: 0 }).expect(400);
      await review(fresh.token, { rating: 6 }).expect(400);
      await review(fresh.token, { rating: 4.5 }).expect(400);
      await review(fresh.token, {}).expect(400);
      await review(fresh.token, {
        rating: 3,
        comment: 'x'.repeat(2001),
      }).expect(400);
    } finally {
      await fresh.cleanup();
    }
  });

  it('is for logged-in customers only', async () => {
    await http()
      .post(`/api/books/${bookId}/reviews`)
      .send({ rating: 5 })
      .expect(401);
    await review(admin, { rating: 5 }).expect(403);
  });

  it('answers 404 for a missing book', async () => {
    await http().get('/api/books/999999999/reviews').expect(404);
    await as(ben.token, http().post('/api/books/999999999/reviews'))
      .send({ rating: 3 })
      .expect(404);
  });

  it('lets the author or an admin delete a review, nobody else', async () => {
    const items = (await http().get(`/api/books/${bookId}/reviews`)).body
      .items as { id: number; user: { id: number } }[];
    const bens = items.find((r) => r.user.id === ben.user.id)!;
    const cals = items.find((r) => r.user.id === cal.user.id)!;

    await http().delete(`/api/books/${bookId}/reviews/${bens.id}`).expect(401);
    await as(
      ana.token,
      http().delete(`/api/books/${bookId}/reviews/${bens.id}`),
    ).expect(403);
    await as(
      ben.token,
      http().delete(`/api/books/${bookId}/reviews/${bens.id}`),
    ).expect(204);
    await as(
      admin,
      http().delete(`/api/books/${bookId}/reviews/${cals.id}`),
    ).expect(204);
    await as(
      admin,
      http().delete(`/api/books/${bookId}/reviews/${cals.id}`),
    ).expect(404);

    const res = await http().get(`/api/books/${bookId}/reviews`).expect(200);
    expect(res.body).toMatchObject({ count: 1, average: 5 });
    // After deleting, Ben may write a new one
    await review(ben.token, { rating: 2 }).expect(201);
  });
});
