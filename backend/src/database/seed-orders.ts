import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import bcrypt from 'bcryptjs';
import { DataSource, EntityManager, In } from 'typeorm';
import { AppModule } from '../app.module.js';
import { Book } from '../books/book.entity.js';
import {
  Fulfillment,
  Order,
  OrderChannel,
  OrderStatus,
} from '../orders/order.entity.js';
import { OrderItem } from '../orders/order-item.entity.js';
import { Review } from '../reviews/review.entity.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { Role, User } from '../users/user.entity.js';

/**
 * `npm run seed:orders`: a month of sample sales, so the dashboard, the
 * orders list and the book pages look like a shop that is open.
 *
 * - 4 sample readers (password `reader123`), with orders over the last 29
 *   days: online delivery, pickup and walk-in sales, in realistic statuses.
 * - Every sale lowers stock through StockService, like the real app; books
 *   are never taken below their low-stock level + 2.
 * - A few reviews from those readers.
 *
 * Runs once: if the sample readers already have orders, it does nothing.
 * Run `npm run seed` first.
 */
const logger = new Logger('SeedOrders');

const READERS = [
  { name: 'Lena Hart', email: 'lena@bookstore.local' },
  { name: 'Marco Rossi', email: 'marco@bookstore.local' },
  { name: 'Sara Novak', email: 'sara@bookstore.local' },
  { name: 'Tom Weber', email: 'tom@bookstore.local' },
];

const COMMENTS = [
  'Could not put it down.',
  'A classic for a reason.',
  'Slow start, but worth it.',
  'Beautifully written.',
  'My book club loved it.',
  'Good, though a bit long.',
  null,
];

/** A small seeded random generator, so every run creates the same data. */
function random(seed: number) {
  let s = seed;
  const next = () => {
    s = (s * 1664525 + 1013904223) % 2 ** 32;
    return s / 2 ** 32;
  };
  return {
    next,
    int: (min: number, max: number) =>
      min + Math.floor(next() * (max - min + 1)),
    pick: <T>(items: readonly T[]) => items[Math.floor(next() * items.length)],
  };
}

async function seedOrders(): Promise<void> {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const db = app.get(DataSource);
    const stock = app.get(StockService);
    await db.transaction(async (m) => {
      const readers = await ensureReaders(m);
      const done = await m.getRepository(Order).existsBy({
        userId: In(readers.map((r) => r.id)),
      });
      if (done) {
        logger.log('Sample orders already exist. Nothing to do.');
        return;
      }
      const admin = await m
        .getRepository(User)
        .findOneByOrFail({ role: Role.ADMIN });
      const books = await m.getRepository(Book).find({ order: { id: 'ASC' } });
      if (books.length === 0)
        throw new Error('No books: run `npm run seed` first');

      // The first stock must come before the first sample sale
      await m.query(
        `UPDATE stock_movements SET created_at = CURDATE() - INTERVAL 35 DAY
          WHERE note IN ('Initial stock (seed)', 'Opening balance')
            AND created_at > CURDATE() - INTERVAL 35 DAY`,
      );

      const rnd = random(42);
      const bought = new Map<number, Set<number>>(); // reader → books
      let orders = 0;

      // Oldest day first; busier toward today
      for (let daysAgo = 29; daysAgo >= 1; daysAgo--) {
        const count = rnd.int(0, daysAgo < 10 ? 3 : 2);
        for (let n = 0; n < count; n++) {
          const placed = new Date();
          placed.setDate(placed.getDate() - daysAgo);
          placed.setHours(rnd.int(9, 19), rnd.int(0, 59), rnd.int(0, 59), 0);

          // 1 to 3 different books that can spare a copy or two
          const lines: { book: Book; quantity: number }[] = [];
          for (let k = rnd.int(1, 3); k > 0; k--) {
            const book = rnd.pick(books);
            const quantity = rnd.int(1, 2);
            if (lines.some((l) => l.book.id === book.id)) continue;
            if (book.stock - quantity < book.lowStockThreshold + 2) continue;
            lines.push({ book, quantity });
          }
          if (lines.length === 0) continue;

          const walkIn = rnd.next() < 0.3;
          const reader = walkIn ? null : rnd.pick(readers);
          const fulfillment =
            walkIn || rnd.next() < 0.4
              ? Fulfillment.PICKUP
              : Fulfillment.DELIVERY;
          const cancelled = !walkIn && rnd.next() < 0.06;
          const status = cancelled
            ? OrderStatus.CANCELLED
            : statusFor(walkIn, fulfillment, daysAgo);
          const total =
            lines.reduce(
              (sum, l) => sum + Math.round(l.book.price * 100) * l.quantity,
              0,
            ) / 100;

          const order = await m.save(
            m.create(Order, {
              userId: reader?.id ?? null,
              channel: walkIn ? OrderChannel.IN_STORE : OrderChannel.ONLINE,
              fulfillment,
              status,
              total,
              shippingAddress:
                fulfillment === Fulfillment.DELIVERY
                  ? {
                      fullName: reader!.name,
                      street: `${rnd.int(1, 120)} Library Lane`,
                      city: rnd.pick([
                        'Prishtina',
                        'Vienna',
                        'Berlin',
                        'Milan',
                      ]),
                      postalCode: String(rnd.int(10000, 99999)),
                      country: rnd.pick([
                        'Kosovo',
                        'Austria',
                        'Germany',
                        'Italy',
                      ]),
                    }
                  : null,
              paymentBrand: walkIn ? rnd.pick(['CASH', 'CARD']) : 'VISA',
              paymentLast4: walkIn ? null : '4242',
            }),
          );
          await m.update(Order, order.id, { createdAt: placed });

          // Lower the stock first, then add the lines (as in checkout).
          // A cancelled order put its stock back, so it moves nothing.
          const sorted = [...lines].sort((a, b) => a.book.id - b.book.id);
          for (const { book, quantity } of sorted) {
            if (!cancelled) {
              const movement = await stock.adjust(
                {
                  bookId: book.id,
                  change: -quantity,
                  reason: StockReason.SALE,
                  note: walkIn
                    ? `Walk-in sale #${order.id}`
                    : `Order #${order.id}`,
                  userId: walkIn ? admin.id : reader!.id,
                },
                m,
              );
              await m.query(
                'UPDATE stock_movements SET created_at = ? WHERE id = ?',
                [placed, movement.id],
              );
              book.stock -= quantity;
              if (reader) {
                bought.set(
                  reader.id,
                  (bought.get(reader.id) ?? new Set()).add(book.id),
                );
              }
            }
            await m.save(
              m.create(OrderItem, {
                orderId: order.id,
                bookId: book.id,
                title: book.title,
                quantity,
                unitPrice: book.price,
              }),
            );
          }
          orders++;
        }
      }

      // Back-dated sales sit between older and newer movements, so work out
      // every running total again in date order
      await m.query(
        `UPDATE stock_movements sm
           JOIN (SELECT id, SUM(\`change\`) OVER (PARTITION BY book_id ORDER BY created_at, id) AS running
                   FROM stock_movements) t ON t.id = sm.id
            SET sm.stock_after = t.running`,
      );

      // Some readers review books they bought
      let reviews = 0;
      for (const reader of readers) {
        for (const bookId of [...(bought.get(reader.id) ?? [])].slice(0, 4)) {
          if (
            await m
              .getRepository(Review)
              .existsBy({ userId: reader.id, bookId })
          )
            continue;
          const review = await m.save(
            m.create(Review, {
              userId: reader.id,
              bookId,
              rating: rnd.pick([3, 4, 4, 5, 5, 5]),
              comment: rnd.pick(COMMENTS),
            }),
          );
          const when = new Date();
          when.setDate(when.getDate() - rnd.int(0, 5));
          await m.update(Review, review.id, { createdAt: when });
          reviews++;
        }
      }

      logger.log(
        `Done: ${orders} sample orders over 29 days and ${reviews} reviews. ` +
          `Sample readers log in with password reader123.`,
      );
    });
  } finally {
    await app.close();
  }
}

function statusFor(walkIn: boolean, fulfillment: Fulfillment, daysAgo: number) {
  if (walkIn) return OrderStatus.COMPLETED;
  if (fulfillment === Fulfillment.DELIVERY) {
    if (daysAgo > 5) return OrderStatus.DELIVERED;
    return daysAgo > 2 ? OrderStatus.SHIPPED : OrderStatus.PENDING;
  }
  if (daysAgo > 3) return OrderStatus.PICKED_UP;
  return daysAgo > 1 ? OrderStatus.READY_FOR_PICKUP : OrderStatus.PENDING;
}

async function ensureReaders(m: EntityManager): Promise<User[]> {
  const repo = m.getRepository(User);
  const hash = await bcrypt.hash('reader123', 10);
  const users: User[] = [];
  for (const r of READERS) {
    users.push(
      (await repo.findOneBy({ email: r.email })) ??
        (await repo.save(
          repo.create({
            ...r,
            username: null,
            passwordHash: hash,
            role: Role.CUSTOMER,
          }),
        )),
    );
  }
  return users;
}

await seedOrders();
