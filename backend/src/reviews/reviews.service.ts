import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import { Book } from '../books/book.entity.js';
import { OrderItem } from '../orders/order-item.entity.js';
import { OrderStatus } from '../orders/order.entity.js';
import { Role } from '../users/user.entity.js';
import { CreateReviewDto, ReviewSummary, ReviewView } from './review.dto.js';
import { Review } from './review.entity.js';

@Injectable()
export class ReviewsService {
  constructor(
    @InjectRepository(Review) private readonly reviews: Repository<Review>,
    @InjectRepository(Book) private readonly books: Repository<Book>,
    @InjectRepository(OrderItem)
    private readonly orderItems: Repository<OrderItem>,
  ) {}

  /** All reviews of a book, newest first, with the average worked out in SQL. */
  async forBook(bookId: number): Promise<ReviewSummary> {
    await this.assertBookExists(bookId);

    const [reviews, stats, buyers] = await Promise.all([
      this.reviews.find({
        where: { bookId },
        relations: { user: true },
        order: { createdAt: 'DESC', id: 'DESC' },
      }),
      this.reviews
        .createQueryBuilder('r')
        .select('r.rating', 'rating')
        .addSelect('COUNT(*)', 'count')
        .where('r.book_id = :bookId', { bookId })
        .groupBy('r.rating')
        .getRawMany<{ rating: number; count: string }>(),
      this.buyerIds(bookId),
    ]);

    const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    let count = 0;
    let stars = 0;
    for (const row of stats) {
      const n = Number(row.count);
      breakdown[Number(row.rating) as 1 | 2 | 3 | 4 | 5] = n;
      count += n;
      stars += n * Number(row.rating);
    }

    return {
      average: count ? Math.round((stars / count) * 10) / 10 : null,
      count,
      breakdown,
      items: reviews.map((r) => toView(r, buyers.has(r.userId))),
    };
  }

  async create(
    bookId: number,
    userId: number,
    dto: CreateReviewDto,
  ): Promise<ReviewView> {
    await this.assertBookExists(bookId);
    try {
      const saved = await this.reviews.save(
        this.reviews.create({
          bookId,
          userId,
          rating: dto.rating,
          comment: dto.comment ?? null,
        }),
      );
      const review = await this.reviews.findOneOrFail({
        where: { id: saved.id },
        relations: { user: true },
      });
      return toView(review, (await this.buyerIds(bookId)).has(userId));
    } catch (err) {
      // The unique index (user, book) is the real guard, even for two
      // requests at the same moment
      if (
        err instanceof QueryFailedError &&
        (err.driverError as { code?: string }).code === 'ER_DUP_ENTRY'
      ) {
        throw new ConflictException('You have already reviewed this book');
      }
      throw err;
    }
  }

  /** The author can delete their review; an admin can delete any (spam). */
  async remove(
    bookId: number,
    reviewId: number,
    user: { sub: number; role: Role },
  ): Promise<void> {
    const review = await this.reviews.findOneBy({ id: reviewId, bookId });
    if (!review) throw new NotFoundException('Review not found');
    if (review.userId !== user.sub && user.role !== Role.ADMIN) {
      throw new ForbiddenException('You can only delete your own review');
    }
    await this.reviews.delete(review.id);
  }

  private async assertBookExists(bookId: number) {
    if (!(await this.books.existsBy({ id: bookId }))) {
      throw new NotFoundException('Book not found');
    }
  }

  /** Users who bought this book online (orders that weren't cancelled). */
  private async buyerIds(bookId: number): Promise<Set<number>> {
    const rows = await this.orderItems
      .createQueryBuilder('item')
      .innerJoin('item.order', 'o')
      .select('DISTINCT o.user_id', 'userId')
      .where('item.book_id = :bookId', { bookId })
      .andWhere('o.user_id IS NOT NULL')
      .andWhere('o.status != :cancelled', {
        cancelled: OrderStatus.CANCELLED,
      })
      .getRawMany<{ userId: number }>();
    return new Set(rows.map((r) => Number(r.userId)));
  }
}

function toView(review: Review, verifiedPurchase: boolean): ReviewView {
  return {
    id: review.id,
    rating: review.rating,
    comment: review.comment,
    createdAt: review.createdAt,
    user: { id: review.user.id, name: review.user.name },
    verifiedPurchase,
  };
}
