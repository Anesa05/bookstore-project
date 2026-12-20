import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { CartLine, CartView } from './cart.dto.js';
import { CartItem } from './cart-item.entity.js';

/** Money is added up in whole cents, so 0.1 + 0.2 never becomes 0.30000000000000004. */
const toCents = (amount: number) => Math.round(amount * 100);

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(CartItem) private readonly items: Repository<CartItem>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
  ) {}

  async getCart(userId: number): Promise<CartView> {
    const rows = await this.items.find({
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

  /** Adds copies of a book. If it is already in the cart, the quantity goes up. */
  async add(userId: number, bookId: number, quantity = 1): Promise<CartView> {
    const book = await this.books.findOneBy({ id: bookId });
    if (!book) throw new NotFoundException('Book not found');
    const existing = await this.items.findOneBy({ userId, bookId });
    const wanted = (existing?.quantity ?? 0) + quantity;
    assertInStock(book, wanted);

    if (existing) {
      existing.quantity = wanted;
      await this.items.save(existing);
    } else {
      await this.items.save(this.items.create({ userId, bookId, quantity }));
    }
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
}
