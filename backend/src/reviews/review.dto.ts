import { Transform } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReviewDto {
  @IsInt({ message: 'Rating must be a whole number of stars' })
  @Min(1, { message: 'Rating must be 1 to 5 stars' })
  @Max(5, { message: 'Rating must be 1 to 5 stars' })
  rating: number;

  // An empty comment is saved as no comment
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() || undefined : value,
  )
  @IsString()
  @MaxLength(2000, { message: 'Comment can be at most 2000 characters' })
  comment?: string;
}

export interface ReviewView {
  id: number;
  rating: number;
  comment: string | null;
  createdAt: Date;
  user: { id: number; name: string };
  /** The reviewer bought this book here (an order that wasn't cancelled). */
  verifiedPurchase: boolean;
}

export interface ReviewSummary {
  /** Rounded to one decimal; null when there are no reviews yet */
  average: number | null;
  count: number;
  /** How many reviews gave 1, 2, 3, 4 and 5 stars */
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>;
  items: ReviewView[];
}
