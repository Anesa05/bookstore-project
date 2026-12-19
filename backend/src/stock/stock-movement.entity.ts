import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Book } from '../books/book.entity.js';
import { User } from '../users/user.entity.js';

export enum StockReason {
  DELIVERY = 'DELIVERY',
  SALE = 'SALE',
  CORRECTION = 'CORRECTION',
  RETURN = 'RETURN',
}

/**
 * One row for every change to a book's stock: how many, why, who and when.
 * books.stock is the current total; this table is the record of how we got there.
 */
@Entity('stock_movements')
@Index(['bookId', 'createdAt'])
export class StockMovement {
  @PrimaryGeneratedColumn()
  id: number;

  // The history belongs to the book: it goes if the book is deleted
  @ManyToOne(() => Book, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'book_id' })
  book: Book;

  @Column({ name: 'book_id' })
  bookId: number;

  /** Positive = copies came in, negative = copies went out. */
  @Column({ type: 'int' })
  change: number;

  /** The stock right after this change, like the balance on a bank statement. */
  @Column({ name: 'stock_after', type: 'int', unsigned: true })
  stockAfter: number;

  @Column({ type: 'enum', enum: StockReason })
  reason: StockReason;

  @Column({ type: 'varchar', length: 255, nullable: true })
  note: string | null;

  // Who logged it. Kept (as null) if that user is ever deleted.
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  user: User | null;

  @Column({ name: 'user_id', type: 'int', nullable: true })
  userId: number | null;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
