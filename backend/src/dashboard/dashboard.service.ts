import { Injectable } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource } from 'typeorm';
import { OrderStatus } from '../orders/order.entity.js';

export interface SalesTotal {
  total: number;
  orders: number;
}

export interface DashboardStats {
  sales: { allTime: SalesTotal; last30Days: SalesTotal };
  byChannel: { ONLINE: SalesTotal; IN_STORE: SalesTotal };
  /** One entry per day for the last 30 days, oldest first (days with no sales are 0). */
  daily: { date: string; total: number; orders: number }[];
  topBooks: {
    bookId: number;
    title: string;
    coverUrl: string | null;
    copies: number;
    revenue: number;
  }[];
  waiting: { pending: number; readyForPickup: number };
  lowStock: number;
}

const CANCELLED = OrderStatus.CANCELLED;

/**
 * Numbers for the admin dashboard. Every sum and count is done by the
 * database (SUM, COUNT, GROUP BY), so only a few small rows come back,
 * however many orders there are. Cancelled orders never count as sales.
 */
@Injectable()
export class DashboardService {
  constructor(@InjectDataSource() private readonly db: DataSource) {}

  async stats(): Promise<DashboardStats> {
    const [totals, channels, daily, topBooks, waiting, lowStock] =
      await Promise.all([
        this.db.query<
          { period: string; total: string | null; orders: string }[]
        >(
          `SELECT 'all' AS period, SUM(total) AS total, COUNT(*) AS orders
             FROM orders WHERE status <> ?
           UNION ALL
           SELECT '30d', SUM(total), COUNT(*)
             FROM orders WHERE status <> ? AND created_at >= CURDATE() - INTERVAL 29 DAY`,
          [CANCELLED, CANCELLED],
        ),
        this.db.query<{ channel: string; total: string; orders: string }[]>(
          `SELECT channel, SUM(total) AS total, COUNT(*) AS orders
             FROM orders WHERE status <> ? GROUP BY channel`,
          [CANCELLED],
        ),
        this.db.query<{ day: string; total: string; orders: string }[]>(
          `SELECT DATE_FORMAT(created_at, '%Y-%m-%d') AS day,
                  SUM(total) AS total, COUNT(*) AS orders
             FROM orders
            WHERE status <> ? AND created_at >= CURDATE() - INTERVAL 29 DAY
            GROUP BY day`,
          [CANCELLED],
        ),
        this.db.query<
          {
            bookId: number;
            title: string;
            coverUrl: string | null;
            copies: string;
            revenue: string;
          }[]
        >(
          `SELECT b.id AS bookId, b.title, b.cover_url AS coverUrl,
                  SUM(i.quantity) AS copies,
                  SUM(i.quantity * i.unit_price) AS revenue
             FROM order_items i
             JOIN orders o ON o.id = i.order_id
             JOIN books b ON b.id = i.book_id
            WHERE o.status <> ?
            GROUP BY b.id, b.title, b.cover_url
            ORDER BY copies DESC, revenue DESC, b.id
            LIMIT 5`,
          [CANCELLED],
        ),
        this.db.query<{ pending: string; ready: string }[]>(
          `SELECT SUM(status = ?) AS pending, SUM(status = ?) AS ready FROM orders`,
          [OrderStatus.PENDING, OrderStatus.READY_FOR_PICKUP],
        ),
        this.db.query<{ n: string }[]>(
          `SELECT COUNT(*) AS n FROM books WHERE stock < low_stock_threshold`,
        ),
      ]);

    const toTotal = (row?: { total: string | null; orders: string }) => ({
      total: Number(row?.total ?? 0),
      orders: Number(row?.orders ?? 0),
    });
    const channel = (name: string) =>
      toTotal(channels.find((c) => c.channel === name));

    return {
      sales: {
        allTime: toTotal(totals.find((t) => t.period === 'all')),
        last30Days: toTotal(totals.find((t) => t.period === '30d')),
      },
      byChannel: { ONLINE: channel('ONLINE'), IN_STORE: channel('IN_STORE') },
      daily: fillDays(daily),
      topBooks: topBooks.map((b) => ({
        bookId: Number(b.bookId),
        title: b.title,
        coverUrl: b.coverUrl,
        copies: Number(b.copies),
        revenue: Number(b.revenue),
      })),
      waiting: {
        pending: Number(waiting[0]?.pending ?? 0),
        readyForPickup: Number(waiting[0]?.ready ?? 0),
      },
      lowStock: Number(lowStock[0]?.n ?? 0),
    };
  }
}

/** The database only returns days that had sales; add the empty days as 0. */
function fillDays(rows: { day: string; total: string; orders: string }[]) {
  const byDay = new Map(rows.map((r) => [r.day, r]));
  const days: DashboardStats['daily'] = [];
  const today = new Date();
  for (let i = 29; i >= 0; i--) {
    const d = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate() - i,
    );
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const row = byDay.get(key);
    days.push({
      date: key,
      total: Number(row?.total ?? 0),
      orders: Number(row?.orders ?? 0),
    });
  }
  return days;
}
