import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { WishlistView } from './wishlist.dto.js';
import { WishlistItem } from './wishlist-item.entity.js';

@Injectable()
export class WishlistService {
  constructor(
    @InjectRepository(WishlistItem)
    private readonly items: Repository<WishlistItem>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
  ) {}

  /** The user's saved books, newest first. */
  async get(userId: number): Promise<WishlistView> {
    const rows = await this.items.find({
      where: { userId },
      relations: { book: { author: true } },
      order: { createdAt: 'DESC', id: 'DESC' },
    });
    return {
      items: rows.map((row) => ({
        addedAt: row.createdAt,
        book: {
          id: row.book.id,
          title: row.book.title,
          price: row.book.price,
          stock: row.book.stock,
          lowStockThreshold: row.book.lowStockThreshold,
          coverUrl: row.book.coverUrl,
          author: { id: row.book.author.id, name: row.book.author.name },
        },
      })),
      bookIds: rows.map((row) => row.bookId),
    };
  }

  /**
   * Saves a book. Saving it again changes nothing (idempotent), and
   * INSERT IGNORE means two quick clicks can't trip the unique index.
   */
  async add(userId: number, bookId: number): Promise<void> {
    const exists = await this.books.existsBy({ id: bookId });
    if (!exists) throw new NotFoundException('Book not found');
    await this.items
      .createQueryBuilder()
      .insert()
      .values({ userId, bookId })
      .orIgnore()
      // An ignored duplicate has no new id; don't ask TypeORM to read one back
      .updateEntity(false)
      .execute();
  }

  /** Removes a book. Removing one that isn't saved is fine too. */
  async remove(userId: number, bookId: number): Promise<void> {
    await this.items.delete({ userId, bookId });
  }
}
