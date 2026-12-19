import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Author } from '../authors/author.entity.js';
import { Genre } from '../genres/genre.entity.js';

/** MySQL returns DECIMAL as a string (to keep it exact). Send it as a number. */
const decimalToNumber = {
  to: (value: number) => value,
  from: (value: string | null) => (value === null ? null : Number(value)),
};

@Entity('books')
export class Book {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  title: string;

  // Stored without hyphens, e.g. "9780141439518"
  @Column({ length: 13, unique: true })
  isbn: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  // DECIMAL, not FLOAT: money must be exact
  @Column({
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalToNumber,
  })
  price: number;

  // Changed only through stock movements (step 5), never set directly
  @Column({ type: 'int', unsigned: true, default: 0 })
  stock: number;

  @Column({
    name: 'low_stock_threshold',
    type: 'int',
    unsigned: true,
    default: 5,
  })
  lowStockThreshold: number;

  // Where the book stands in the shop, e.g. "Fiction / B3"
  @Column({
    name: 'shelf_location',
    type: 'varchar',
    length: 50,
    nullable: true,
  })
  shelfLocation: string | null;

  @Column({ name: 'cover_url', type: 'varchar', length: 500, nullable: true })
  coverUrl: string | null;

  @Column({ name: 'published_year', type: 'smallint', nullable: true })
  publishedYear: number | null;

  // RESTRICT: the database refuses to delete an author who still has books
  @ManyToOne(() => Author, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'author_id' })
  author: Author;

  @Column({ name: 'author_id' })
  authorId: number;

  @ManyToOne(() => Genre, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'genre_id' })
  genre: Genre;

  @Column({ name: 'genre_id' })
  genreId: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
