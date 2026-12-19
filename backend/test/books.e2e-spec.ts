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

interface BookBody {
  id: number;
  title: string;
  price: number;
  stock: number;
  author: { name: string };
  genre: { id: number; name: string };
}

describe('Books (e2e)', () => {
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

  const createBook = async (fields: Record<string, unknown>) => {
    const res = await asAdmin(http().post('/api/books'))
      .send({
        isbn: randomIsbn13(),
        price: 10,
        authorId,
        genreId,
        ...fields,
      })
      .expect(201);
    bookIds.push(res.body.id);
    return res.body as BookBody;
  };

  beforeAll(async () => {
    app = await createTestApp();
    admin = await adminToken(app);
    customer = await createCustomer(app);
    authorId = (
      await asAdmin(http().post('/api/authors'))
        .send({ name: `Zed Testwriter ${tag}` })
        .expect(201)
    ).body.id;
    genreId = (
      await asAdmin(http().post('/api/genres'))
        .send({ name: `Testgenre ${tag}` })
        .expect(201)
    ).body.id;

    // Three books in our own genre, so filters only see these
    await createBook({
      title: `Alpha ${tag}`,
      price: 5.5,
      publishedYear: 2001,
    });
    await createBook({ title: `Beta ${tag}`, price: 20, publishedYear: 2020 });
    await createBook({ title: `Gamma ${tag}`, price: 12.99 });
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

  const list = async (query: Record<string, string | number>) =>
    (
      await http()
        .get('/api/books')
        .query({ genre: genreId, ...query })
        .expect(200)
    ).body as {
      items: BookBody[];
      total: number;
      page: number;
      pageSize: number;
    };

  it('creates a book with its author, genre and first stock', async () => {
    const book = await createBook({
      title: `Delta ${tag}`,
      price: 8,
      stock: 7,
      shelfLocation: 'Fiction / B3',
      coverUrl: 'https://covers.example.com/delta.jpg',
    });
    expect(book).toMatchObject({
      title: `Delta ${tag}`,
      price: 8,
      stock: 7,
      shelfLocation: 'Fiction / B3',
      lowStockThreshold: 5,
      author: { id: authorId },
      genre: { id: genreId },
    });
  });

  it('lists with pagination', async () => {
    const page1 = await list({ pageSize: 2, page: 1 });
    expect(page1.total).toBe(4);
    expect(page1.items).toHaveLength(2);
    expect(page1).toMatchObject({ page: 1, pageSize: 2 });
    const page2 = await list({ pageSize: 2, page: 2 });
    expect(page2.items.map((b) => b.title)).not.toContain(page1.items[0].title);
  });

  it('searches by title and by author name', async () => {
    const byTitle = await list({ search: `beta ${tag}` });
    expect(byTitle.items.map((b) => b.title)).toEqual([`Beta ${tag}`]);
    const byAuthor = await list({ search: 'Zed Testwriter' });
    expect(byAuthor.total).toBe(4);
  });

  it('treats % in a search as a normal character', async () => {
    expect((await list({ search: '%' })).total).toBe(0);
  });

  it('filters by price and sorts', async () => {
    const mid = await list({ minPrice: 6, maxPrice: 15, sort: 'price_asc' });
    expect(mid.items.map((b) => b.price)).toEqual([8, 12.99]);
    const desc = await list({ sort: 'price_desc' });
    expect(desc.items[0].price).toBe(20);
    const newest = await list({ sort: 'newest' });
    expect(newest.items[0].title).toBe(`Beta ${tag}`);
  });

  it('rejects a bad query with 400', async () => {
    await http().get('/api/books?sort=random').expect(400);
    await http().get('/api/books?pageSize=500').expect(400);
  });

  it('gets one book with its author and genre, or 404', async () => {
    const res = await http().get(`/api/books/${bookIds[0]}`).expect(200);
    expect(res.body.author.name).toBe(`Zed Testwriter ${tag}`);
    expect(res.body.genre.id).toBe(genreId);
    await http().get('/api/books/999999999').expect(404);
  });

  it('updates a book with PUT but never changes its stock', async () => {
    const book = await createBook({ title: `Epsilon ${tag}`, stock: 3 });
    const res = await asAdmin(http().put(`/api/books/${book.id}`))
      .send({
        title: `Epsilon ${tag} (2nd ed.)`,
        isbn: randomIsbn13(),
        price: 15,
        stock: 999,
        authorId,
        genreId,
      })
      .expect(200);
    expect(res.body).toMatchObject({
      title: `Epsilon ${tag} (2nd ed.)`,
      price: 15,
      stock: 3,
    });
  });

  it('validates the body', async () => {
    const base = { title: 'X', price: 10, authorId, genreId };
    await asAdmin(http().post('/api/books'))
      .send({ ...base, isbn: '9780000000000' }) // wrong check digit
      .expect(400);
    await asAdmin(http().post('/api/books'))
      .send({ ...base, isbn: randomIsbn13(), price: -1 })
      .expect(400);
    await asAdmin(http().post('/api/books'))
      .send({ ...base, isbn: randomIsbn13(), coverUrl: 'not a url' })
      .expect(400);
    const res = await asAdmin(http().post('/api/books'))
      .send({ ...base, isbn: randomIsbn13(), authorId: 999999999 })
      .expect(400);
    expect(res.body.message).toContain('Author');
  });

  it('returns 409 for a duplicate ISBN, even written with hyphens', async () => {
    const isbn = randomIsbn13();
    await createBook({ title: `Zeta ${tag}`, isbn });
    const hyphenated = `${isbn.slice(0, 3)}-${isbn.slice(3)}`;
    await asAdmin(http().post('/api/books'))
      .send({ title: 'Copy', isbn: hyphenated, price: 1, authorId, genreId })
      .expect(409);
  });

  it('only lets admins write', async () => {
    await http().post('/api/books').send({}).expect(401);
    await http()
      .delete(`/api/books/${bookIds[0]}`)
      .set('Authorization', `Bearer ${customer.token}`)
      .expect(403);
  });

  it('refuses to delete an author or genre that still has books (409)', async () => {
    await asAdmin(http().delete(`/api/authors/${authorId}`)).expect(409);
    const res = await asAdmin(http().delete(`/api/genres/${genreId}`)).expect(
      409,
    );
    expect(res.body.message).toContain('still has');
  });

  it('deletes a book', async () => {
    const book = await createBook({ title: `Eta ${tag}` });
    await asAdmin(http().delete(`/api/books/${book.id}`)).expect(204);
    await http().get(`/api/books/${book.id}`).expect(404);
  });
});
