import { Transform } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  NotEquals,
} from 'class-validator';
import { StockReason } from './stock-movement.entity.js';

/** Reasons an admin can log by hand. SALE comes only from orders and walk-in sales. */
export const MANUAL_REASONS = [
  StockReason.DELIVERY,
  StockReason.CORRECTION,
  StockReason.RETURN,
] as const;

/** Body for POST /api/admin/books/:id/stock */
export class StockChangeDto {
  /** +10 for ten copies in, -2 for two copies out. */
  @IsInt()
  @NotEquals(0)
  @Min(-100000)
  @Max(100000)
  change: number;

  @IsIn(MANUAL_REASONS)
  reason: (typeof MANUAL_REASONS)[number];

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MaxLength(255)
  note?: string;
}

/** A movement as the API sends it: who logged it, without their private fields. */
export interface StockMovementView {
  id: number;
  change: number;
  stockAfter: number;
  reason: StockReason;
  note: string | null;
  createdAt: Date;
  user: { id: number; name: string } | null;
}
