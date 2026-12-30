import { Transform } from 'class-transformer';
import {
  IsInt,
  IsISBN,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

/**
 * Keeps every order total inside the DECIMAL(10,2) column. Outside strict mode
 * MySQL would quietly store a too-large total as 99999999.99.
 */
const MAX_PRICE = 9999.99;

/**
 * Body for replacing a book with PUT. It has no stock field: stock is only
 * changed through stock movements, so every change has a history.
 */
export class BookDto {
  @Transform(trim)
  @IsString()
  @MinLength(1)
  @MaxLength(255)
  title: string;

  // ISBN-10 or ISBN-13, hyphens allowed. The check digit is verified.
  @IsISBN(undefined, {
    message: 'ISBN is not valid: check the digits (10 or 13, hyphens allowed)',
  })
  isbn: string;

  @IsOptional()
  @IsString()
  @MaxLength(10000)
  description?: string | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_PRICE, { message: 'Price can be at most 9999.99' })
  price: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  lowStockThreshold?: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(50)
  shelfLocation?: string | null;

  @IsOptional()
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'Cover URL must be a full web address (https://…)' },
  )
  @MaxLength(500)
  coverUrl?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1000)
  @Max(new Date().getFullYear() + 1)
  publishedYear?: number | null;

  @IsInt()
  authorId: number;

  @IsInt()
  genreId: number;
}

/** Body for creating a book: the same, plus the first stock count. */
export class CreateBookDto extends BookDto {
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(100000)
  stock?: number;
}
