import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import bcrypt from 'bcryptjs';
import { DataSource, EntityManager } from 'typeorm';
import { AppModule } from '../app.module.js';
import { Author } from '../authors/author.entity.js';
import { Book } from '../books/book.entity.js';
import { Genre } from '../genres/genre.entity.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { Role, User } from '../users/user.entity.js';
import { coverUrl, seedAuthors, seedBooks, seedGenres } from './seed-data.js';

/**
 * `npm run seed`: fills the database with demo data.
 *
 * Safe to run many times: it only adds what is missing (matched by genre
 * name, author name, ISBN and email), and never changes existing rows, so
 * stock you changed by hand is kept.
 *
 * It boots the app without the web server, so migrations run and the demo
 * admin is created first, exactly as on a normal start.
 */
const logger = new Logger('Seed');

async function seed(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    await app.get(DataSource).transaction(async (manager) => {
      const genres = await ensureGenres(manager);
      const authors = await ensureAuthors(manager);
      const added = await ensureBooks(
        manager,
        genres,
        authors,
        app.get(StockService),
      );
      const customer = await ensureCustomer(manager);
      logger.log(
        `Done: ${added} new book(s), ${seedBooks.length} in the demo set. ` +
          `Demo customer: ${customer}`,
      );
    });
  } finally {
    await app.close();
  }
}

async function ensureGenres(m: EntityManager): Promise<Map<string, Genre>> {
  const repo = m.getRepository(Genre);
  const byName = new Map<string, Genre>();
  for (const name of seedGenres) {
    const genre =
      (await repo.findOneBy({ name })) ??
      (await repo.save(repo.create({ name })));
    byName.set(name, genre);
  }
  return byName;
}

async function ensureAuthors(m: EntityManager): Promise<Map<string, Author>> {
  const repo = m.getRepository(Author);
  const byName = new Map<string, Author>();
  for (const [name, bio] of Object.entries(seedAuthors)) {
    const author =
      (await repo.findOneBy({ name })) ??
      (await repo.save(repo.create({ name, bio })));
    byName.set(name, author);
  }
  return byName;
}

async function ensureBooks(
  m: EntityManager,
  genres: Map<string, Genre>,
  authors: Map<string, Author>,
  stock: StockService,
): Promise<number> {
  const repo = m.getRepository(Book);
  const admin = await m.getRepository(User).findOneBy({ role: Role.ADMIN });
  let added = 0;
  for (const b of seedBooks) {
    if (await repo.existsBy({ isbn: b.isbn })) continue;
    const author = authors.get(b.author);
    const genre = genres.get(b.genre);
    if (!author || !genre) {
      throw new Error(
        `Seed data error: unknown author or genre in "${b.title}"`,
      );
    }
    // Like the API: start at 0, then log the first stock as a delivery
    const book = await repo.save(
      repo.create({
        title: b.title,
        isbn: b.isbn,
        description: b.description,
        price: b.price,
        stock: 0,
        lowStockThreshold: 5,
        shelfLocation: b.shelf,
        coverUrl: coverUrl(b.isbn),
        publishedYear: b.year,
        authorId: author.id,
        genreId: genre.id,
      }),
    );
    if (b.stock > 0) {
      await stock.adjust(
        {
          bookId: book.id,
          change: b.stock,
          reason: StockReason.DELIVERY,
          note: 'Initial stock (seed)',
          userId: admin?.id ?? null,
        },
        m,
      );
    }
    added++;
  }
  return added;
}

async function ensureCustomer(m: EntityManager): Promise<string> {
  const repo = m.getRepository(User);
  const email = 'customer@bookstore.local';
  if (!(await repo.existsBy({ email }))) {
    await repo.save(
      repo.create({
        name: 'Demo Customer',
        username: 'customer',
        email,
        passwordHash: await bcrypt.hash('customer123', 10),
        role: Role.CUSTOMER,
      }),
    );
  }
  return 'customer / customer123';
}

await seed();
