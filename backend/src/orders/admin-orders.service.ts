import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Page } from '../books/book-query.dto.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { AdminOrderQueryDto } from './admin-order.dto.js';
import { OrderView } from './order.dto.js';
import { Order, OrderStatus } from './order.entity.js';
import { nextStatuses } from './order-status.js';
import { toView } from './orders.service.js';

@Injectable()
export class AdminOrdersService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    private readonly stockService: StockService,
  ) {}

  async findAll(query: AdminOrderQueryDto): Promise<Page<OrderView>> {
    const qb = this.orders
      .createQueryBuilder('o')
      .leftJoinAndSelect('o.user', 'user')
      .leftJoinAndSelect('o.items', 'item')
      .leftJoinAndSelect('item.book', 'book');

    if (query.status)
      qb.andWhere('o.status = :status', { status: query.status });
    if (query.channel) {
      qb.andWhere('o.channel = :channel', { channel: query.channel });
    }
    if (query.search) {
      const id = /^#?(\d+)$/.exec(query.search)?.[1];
      if (id) {
        qb.andWhere('o.id = :id', { id: Number(id) });
      } else {
        const like = `%${query.search.replace(/[\\%_]/g, '\\$&')}%`;
        qb.andWhere('(user.name LIKE :like OR user.email LIKE :like)', {
          like,
        });
      }
    }

    // Count and page on the orders alone, then load their items
    const total = await qb.clone().getCount();
    const ids = await qb
      .clone()
      .select('o.id', 'id')
      .orderBy('o.created_at', 'DESC')
      .addOrderBy('o.id', 'DESC')
      .offset((query.page - 1) * query.pageSize)
      .limit(query.pageSize)
      .getRawMany<{ id: number }>();

    const orders = ids.length
      ? await qb
          .andWhereInIds(ids.map((r) => r.id))
          .orderBy('o.createdAt', 'DESC')
          .addOrderBy('o.id', 'DESC')
          .getMany()
      : [];

    return {
      items: orders.map((o) => this.view(o)),
      total,
      page: query.page,
      pageSize: query.pageSize,
    };
  }

  async findOne(id: number): Promise<OrderView> {
    return this.view(await this.load(id));
  }

  /**
   * Moves an order to its next status, if the flow allows it.
   * The UPDATE only matches if the status is still the one we checked, so two
   * admins clicking at once can't both win (and stock is never put back twice).
   * Cancelling puts every book back in stock with a RETURN movement.
   */
  async setStatus(
    id: number,
    status: OrderStatus,
    adminId: number,
  ): Promise<OrderView> {
    const order = await this.load(id);
    const allowed = nextStatuses(order);
    if (!allowed.includes(status)) {
      throw new BadRequestException(
        allowed.length
          ? `Order #${id} can't go from ${order.status} to ${status}. Allowed: ${allowed.join(', ')}`
          : `Order #${id} is ${order.status} and can't be changed`,
      );
    }

    await this.dataSource.transaction(async (manager) => {
      const result = await manager
        .createQueryBuilder()
        .update(Order)
        .set({ status })
        .where('id = :id AND status = :current', {
          id,
          current: order.status,
        })
        .execute();
      if (result.affected !== 1) {
        throw new ConflictException(
          `Order #${id} was changed by someone else. Reload and try again.`,
        );
      }

      if (status === OrderStatus.CANCELLED) {
        const items = [...order.items].sort((a, b) => a.bookId - b.bookId);
        for (const item of items) {
          await this.stockService.adjust(
            {
              bookId: item.bookId,
              change: item.quantity,
              reason: StockReason.RETURN,
              note: `Order #${id} cancelled`,
              userId: adminId,
            },
            manager,
          );
        }
      }
    });

    return this.findOne(id);
  }

  private async load(id: number): Promise<Order> {
    const order = await this.orders.findOne({
      where: { id },
      relations: { user: true, items: { book: true } },
    });
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  private view(order: Order): OrderView {
    return {
      ...toView(order),
      customer: order.user
        ? { id: order.user.id, name: order.user.name, email: order.user.email }
        : null,
      nextStatuses: nextStatuses(order),
    };
  }
}
