import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { Book } from '../books/book.entity.js';
import { User } from '../users/user.entity.js';

/** One book in a user's cart. A user has at most one row per book. */
@Entity('cart_items')
@Unique(['userId', 'bookId'])
export class CartItem {
  @PrimaryGeneratedColumn()
  id: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column({ name: 'user_id' })
  userId: number;

  @ManyToOne(() => Book, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'book_id' })
  book: Book;

  @Column({ name: 'book_id' })
  bookId: number;

  @Column({ type: 'int', unsigned: true })
  quantity: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
