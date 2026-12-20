import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectDataSource, InjectRepository } from '@nestjs/typeorm';
import { DataSource, Not, Repository } from 'typeorm';
import { Author } from '../authors/author.entity.js';
import { Genre } from '../genres/genre.entity.js';
import { OrderItem } from '../orders/order-item.entity.js';
import { StockReason } from '../stock/stock-movement.entity.js';
import { StockService } from '../stock/stock.service.js';
import { BookQueryDto, Page } from './book-query.dto.js';
import { BookDto, CreateBookDto } from './book.dto.js';
import { Book } from './book.entity.js';

/** Escapes the LIKE wildcards % and _ so a search for "50%" means "50%". */
const escapeLike = (text: string) => text.replace(/[\\%_]/g, '\\$&');

@Injectable()
export class BooksService {
  constructor(
    @InjectDataSource() private readonly dataSource: DataSource,
    private readonly stockService: StockService,
    @InjectRepository(Book) private readonly books: Repository<Book>,
    @InjectRepository(Author) private readonly authors: Repository<Author>,
    @InjectRepository(Genre) private readonly genres: Repository<Genre>,
    @InjectRepository(OrderItem)
    private readonly orderItems: Repository<OrderItem>,
  ) {}

  async findAll(query: BookQueryDto): Promise<Page<Book>> {
    const { search, genre, minPrice, maxPrice, sort, page, pageSize } = query;
    const qb = this.books
      .createQueryBuilder('book')
      .innerJoinAndSelect('book.author', 'author')
      .innerJoinAndSelect('book.genre', 'genre');

    if (search?.trim()) {
      qb.andWhere('(book.title LIKE :q OR author.name LIKE :q)', {
        q: `%${escapeLike(search.trim())}%`,
      });
    }
    if (genre !== undefined) qb.andWhere('book.genreId = :genre', { genre });
    if (minPrice !== undefined) {
      qb.andWhere('book.price >= :minPrice', { minPrice });
    }
    if (maxPrice !== undefined) {
      qb.andWhere('book.price <= :maxPrice', { maxPrice });
    }

    switch (sort) {
      case 'price_asc':
        qb.orderBy('book.price', 'ASC');
        break;
      case 'price_desc':
        qb.orderBy('book.price', 'DESC');
        break;
      case 'newest':
        // In MySQL, NULLs sort lowest, so books with no year come last
        qb.orderBy('book.publishedYear', 'DESC');
        break;
      default:
        qb.orderBy('book.title', 'ASC');
    }
    // A unique tie-breaker keeps pages stable when sort values are equal
    qb.addOrderBy('book.id', 'ASC');

    // offset/limit is safe here: each book joins to one author and one genre,
    // so the joins never add extra rows
    const [items, total] = await qb
      .offset((page - 1) * pageSize)
      .limit(pageSize)
      .getManyAndCount();
    return { items, total, page, pageSize };
  }

  async findOne(id: number): Promise<Book> {
    const book = await this.books.findOne({
      where: { id },
      relations: { author: true, genre: true },
    });
    if (!book) throw new NotFoundException('Book not found');
    return book;
  }

  /**
   * Creates the book with 0 copies, then logs the first stock as a DELIVERY,
   * in one transaction, so the history adds up from the very first copy.
   */
  async create(dto: CreateBookDto, userId: number): Promise<Book> {
    const isbn = normalizeIsbn(dto.isbn);
    await this.assertValid(dto, isbn);
    const id = await this.dataSource.transaction(async (manager) => {
      const book = await manager.save(
        manager.create(Book, { ...this.fields(dto, isbn), stock: 0 }),
      );
      if (dto.stock) {
        await this.stockService.adjust(
          {
            bookId: book.id,
            change: dto.stock,
            reason: StockReason.DELIVERY,
            note: 'Initial stock',
            userId,
          },
          manager,
        );
      }
      return book.id;
    });
    return this.findOne(id);
  }

  async update(id: number, dto: BookDto): Promise<Book> {
    const book = await this.findOne(id);
    const isbn = normalizeIsbn(dto.isbn);
    await this.assertValid(dto, isbn, id);
    // Keep stock as it is: see BookDto
    await this.books.update(id, this.fields(dto, isbn));
    return this.findOne(book.id);
  }

  async remove(id: number): Promise<void> {
    const book = await this.findOne(id);
    // Sold books stay, so order history is never broken
    if (await this.orderItems.existsBy({ bookId: id })) {
      throw new ConflictException(
        'Cannot delete: this book is in orders. Set its stock to 0 instead.',
      );
    }
    await this.books.remove(book);
  }

  /** The columns a create or a PUT sets. Missing optional fields become empty. */
  private fields(dto: BookDto, isbn: string) {
    return {
      title: dto.title,
      isbn,
      description: dto.description ?? null,
      price: dto.price,
      lowStockThreshold: dto.lowStockThreshold ?? 5,
      shelfLocation: dto.shelfLocation || null,
      coverUrl: dto.coverUrl || null,
      publishedYear: dto.publishedYear ?? null,
      authorId: dto.authorId,
      genreId: dto.genreId,
    };
  }

  /** Clear 400/409 answers instead of foreign-key or unique-index errors. */
  private async assertValid(
    dto: BookDto,
    isbn: string,
    exceptId?: number,
  ): Promise<void> {
    if (!(await this.authors.existsBy({ id: dto.authorId }))) {
      throw new BadRequestException(`Author ${dto.authorId} does not exist`);
    }
    if (!(await this.genres.existsBy({ id: dto.genreId }))) {
      throw new BadRequestException(`Genre ${dto.genreId} does not exist`);
    }
    const isbnTaken = await this.books.exists({
      where: { isbn, ...(exceptId ? { id: Not(exceptId) } : {}) },
    });
    if (isbnTaken) {
      throw new ConflictException(`A book with ISBN ${isbn} already exists`);
    }
  }
}

function normalizeIsbn(isbn: string): string {
  return isbn.replace(/[\s-]/g, '').toUpperCase();
}
