import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, EntityManager, Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { CartLine, CartView, MAX_COPIES } from './cart.dto.js';
import { CartItem } from './cart-item.entity.js';

/** Money is added up in whole cents, so 0.1 + 0.2 never becomes 0.30000000000000004. */
const toCents = (amount: number) => Math.round(amount * 100);

@Injectable()
export class CartService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
  ) {}

  /** Pass `manager` to read inside a transaction that is already running. */
  async getCart(
    userId: number,
    manager: EntityManager = this.dataSource.manager,
  ): Promise<CartView> {
    const rows = await manager.find(CartItem, {
      where: { userId },
      relations: { book: { author: true } },
      order: { createdAt: 'ASC', id: 'ASC' },
    });
    const items: CartLine[] = rows.map((row) => ({
      id: row.id,
      quantity: row.quantity,
      lineTotal: (toCents(row.book.price) * row.quantity) / 100,
      notEnoughStock: row.quantity > row.book.stock,
      book: {
        id: row.book.id,
        title: row.book.title,
        price: row.book.price,
        stock: row.book.stock,
        coverUrl: row.book.coverUrl,
        author: { id: row.book.author.id, name: row.book.author.name },
      },
    }));
    return {
      items,
      count: items.reduce((sum, i) => sum + i.quantity, 0),
      subtotal: items.reduce((sum, i) => sum + toCents(i.lineTotal), 0) / 100,
    };
  }

  /**
   * Locks the user's cart until the transaction ends (SELECT … FOR UPDATE),
   * then reads it. Anyone else who wants to lock it waits, and then sees the
   * cart as this transaction left it.
   */
  async lockCart(userId: number, manager: EntityManager): Promise<CartView> {
    await manager.find(CartItem, {
      where: { userId },
      lock: { mode: 'pessimistic_write' },
    });
    return this.getCart(userId, manager);
  }

  /**
   * Adds copies of a book. If it is already in the cart, the quantity goes up.
   * The database does "insert or add" in one atomic statement, so quick double
   * clicks are all counted. Too many copies: the transaction is rolled back.
   */
  async add(userId: number, bookId: number, quantity = 1): Promise<CartView> {
    const book = await this.books.findOneBy({ id: bookId });
    if (!book) throw new NotFoundException('Book not found');
    assertInStock(book, quantity);

    await this.dataSource.transaction(async (manager) => {
      await manager.query(
        `INSERT INTO cart_items (user_id, book_id, quantity) VALUES (?, ?, ?)
         ON DUPLICATE KEY UPDATE quantity = quantity + ?`,
        [userId, bookId, quantity, quantity],
      );
      const line = await manager.findOneByOrFail(CartItem, { userId, bookId });
      assertInStock(book, line.quantity);
    });
    return this.getCart(userId);
  }

  async setQuantity(
    userId: number,
    itemId: number,
    quantity: number,
  ): Promise<CartView> {
    const item = await this.findOwnItem(userId, itemId);
    assertInStock(item.book, quantity);
    item.quantity = quantity;
    await this.items.save(item);
    return this.getCart(userId);
  }

  async remove(userId: number, itemId: number): Promise<void> {
    const item = await this.findOwnItem(userId, itemId);
    await this.items.remove(item);
  }

  /** Someone else's item answers 404, the same as a missing one. */
  private async findOwnItem(userId: number, itemId: number): Promise<CartItem> {
    const item = await this.items.findOne({
      where: { id: itemId, userId },
      relations: { book: true },
    });
    if (!item) throw new NotFoundException('Cart item not found');
    return item;
  }
}

function assertInStock(book: Book, quantity: number): void {
  if (book.stock === 0) {
    throw new ConflictException(`"${book.title}" is out of stock`);
  }
  if (quantity > book.stock) {
    throw new ConflictException(
      `Only ${book.stock} ${book.stock === 1 ? 'copy' : 'copies'} of "${book.title}" in stock`,
    );
  }
  if (quantity > MAX_COPIES) {
    throw new ConflictException(
      `You can order at most ${MAX_COPIES} copies of "${book.title}"`,
    );
  }
}
