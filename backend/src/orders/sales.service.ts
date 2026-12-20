import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';
import { DataSource, In } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { AdminOrdersService } from './admin-orders.service.js';
import { OrderView } from './order.dto.js';
import {
  Fulfillment,
  Order,
  OrderChannel,
  OrderStatus,
} from './order.entity.js';
import { OrderItem } from './order-item.entity.js';
import { CreateSaleDto } from './sale.dto.js';

@Injectable()
export class SalesService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly stockService: StockService,
    private readonly adminOrders: AdminOrdersService,
  ) {}

  /**
   * Rings up a walk-in sale: an IN_STORE order, COMPLETED at once, with no
   * customer account. Prices come from the database, never from the request.
   * Everything happens in one transaction, like online checkout: if any book
   * doesn't have enough copies, nothing is saved.
   */
  async create(dto: CreateSaleDto, staffId: number): Promise<OrderView> {
    // The same book twice in the basket counts as one line
    const quantities = new Map<number, number>();
    for (const item of dto.items) {
      quantities.set(
        item.bookId,
        (quantities.get(item.bookId) ?? 0) + item.quantity,
      );
    }
    // Sorted by id: books are always locked in the same order (no deadlocks)
    const bookIds = [...quantities.keys()].sort((a, b) => a - b);

    const orderId = await this.dataSource.transaction(async (manager) => {
      const books = await manager.findBy(Book, { id: In(bookIds) });
      const missing = bookIds.filter((id) => !books.some((b) => b.id === id));
      if (missing.length) {
        throw new NotFoundException(`Book not found: ${missing.join(', ')}`);
      }
      const byId = new Map(books.map((b) => [b.id, b]));
      const totalCents = bookIds.reduce(
        (sum, id) =>
          sum + Math.round(byId.get(id)!.price * 100) * quantities.get(id)!,
        0,
      );

      const order = await manager.save(
        manager.create(Order, {
          userId: null,
          channel: OrderChannel.IN_STORE,
          fulfillment: Fulfillment.PICKUP,
          status: OrderStatus.COMPLETED,
          total: totalCents / 100,
          shippingAddress: null,
          paymentBrand: dto.paymentMethod,
          paymentLast4: null,
        }),
      );

      // Lower the stock first, then add the line (see the checkout deadlock note)
      for (const id of bookIds) {
        const book = byId.get(id)!;
        const quantity = quantities.get(id)!;
        await this.stockService.adjust(
          {
            bookId: id,
            change: -quantity,
            reason: StockReason.SALE,
            note: `Walk-in sale #${order.id}`,
            userId: staffId,
          },
          manager,
        );
        await manager.save(
          manager.create(OrderItem, {
            orderId: order.id,
            bookId: id,
            title: book.title,
            quantity,
            unitPrice: book.price,
          }),
        );
      }
      return order.id;
    });

    return this.adminOrders.findOne(orderId);
  }
}
