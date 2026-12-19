import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { StockMovementView } from './stock.dto.js';
import { StockMovement, StockReason } from './stock-movement.entity.js';

export interface StockChange {
  bookId: number;
  change: number;
  reason: StockReason;
  note?: string | null;
  userId?: number | null;
}

@Injectable()
export class StockService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(Book) private readonly books: Repository<Book>,
    @InjectRepository(StockMovement)
    private readonly movements: Repository<StockMovement>,
  ) {}

  /**
   * Changes a book's stock and records why, in one transaction.
   * Pass `manager` to join a transaction that is already running
   * (for example a checkout); otherwise a new one is started.
   */
  async adjust(
    input: StockChange,
    manager?: EntityManager,
  ): Promise<StockMovement> {
    if (!manager) {
      return this.dataSource.transaction((m) => this.adjust(input, m));
    }
    assertSignMatchesReason(input.change, input.reason);

    // One atomic UPDATE: the WHERE makes sure stock can never go below 0,
    // even if two requests arrive at the same moment.
    const amount = Math.abs(input.change);
    const qb = manager
      .createQueryBuilder()
      .update(Book)
      .where('id = :id', { id: input.bookId });
    if (input.change > 0) {
      qb.set({ stock: () => 'stock + :amount' });
    } else {
      qb.set({ stock: () => 'stock - :amount' }).andWhere('stock >= :amount');
    }
    const result = await qb.setParameter('amount', amount).execute();

    const book = await manager.findOne(Book, {
      where: { id: input.bookId },
      select: { id: true, stock: true },
    });
    if (!book) throw new NotFoundException('Book not found');
    if (!result.affected) {
      throw new ConflictException(
        `Not enough stock: ${book.stock} left, cannot remove ${amount}`,
      );
    }

    return manager.save(
      manager.create(StockMovement, {
        bookId: input.bookId,
        change: input.change,
        stockAfter: book.stock,
        reason: input.reason,
        note: input.note || null,
        userId: input.userId ?? null,
      }),
    );
  }

  /** One movement, with who logged it. */
  async view(id: number): Promise<StockMovementView> {
    const movement = await this.movements.findOneOrFail({
      where: { id },
      relations: { user: true },
    });
    return this.toView(movement);
  }

  /** The history of one book, newest first. */
  async history(bookId: number): Promise<StockMovementView[]> {
    if (!(await this.books.existsBy({ id: bookId }))) {
      throw new NotFoundException('Book not found');
    }
    const rows = await this.movements.find({
      where: { bookId },
      relations: { user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return rows.map((m) => this.toView(m));
  }

  /** Books under their own low-stock level, emptiest first. */
  lowStock(): Promise<Book[]> {
    return this.books
      .createQueryBuilder('book')
      .innerJoinAndSelect('book.author', 'author')
      .innerJoinAndSelect('book.genre', 'genre')
      .where('book.stock < book.lowStockThreshold')
      .orderBy('book.stock', 'ASC')
      .addOrderBy('book.title', 'ASC')
      .getMany();
  }

  toView(m: StockMovement): StockMovementView {
    return {
      id: m.id,
      change: m.change,
      stockAfter: m.stockAfter,
      reason: m.reason,
      note: m.note,
      createdAt: m.createdAt,
      user: m.user ? { id: m.user.id, name: m.user.name } : null,
    };
  }
}

/** Deliveries and returns add copies; sales remove them; corrections can go either way. */
function assertSignMatchesReason(change: number, reason: StockReason): void {
  if (change === 0) throw new BadRequestException('change must not be 0');
  const mustAdd =
    reason === StockReason.DELIVERY || reason === StockReason.RETURN;
  if (mustAdd && change < 0) {
    throw new BadRequestException(`A ${reason} must add copies (change > 0)`);
  }
  if (reason === StockReason.SALE && change > 0) {
    throw new BadRequestException('A SALE must remove copies (change < 0)');
  }
}
