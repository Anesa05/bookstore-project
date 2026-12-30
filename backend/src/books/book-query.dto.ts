import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export const BOOK_SORTS = [
  'title',
  'price_asc',
  'price_desc',
  'newest',
] as const;
export type BookSort = (typeof BOOK_SORTS)[number];

/** Far beyond any real page. Without a limit, a huge number breaks the SQL. */
export const MAX_PAGE = 100_000;

/** Query string for GET /api/books. Values arrive as strings, so @Type converts them. */
export class BookQueryDto {
  /** Matches the title or the author's name. */
  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;

  /** A genre id. */
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  genre?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minPrice?: number;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  maxPrice?: number;

  @IsOptional()
  @IsIn(BOOK_SORTS)
  sort?: BookSort;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(MAX_PAGE)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  pageSize: number = 12;
}

export interface Page<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
