import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsInt,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';

export const SALE_PAYMENT_METHODS = ['CASH', 'CARD'] as const;
export type SalePaymentMethod = (typeof SALE_PAYMENT_METHODS)[number];

export class SaleItemDto {
  @IsInt()
  @Min(1)
  bookId: number;

  @IsInt()
  @Min(1)
  @Max(100)
  quantity: number;
}

/** Body for POST /api/admin/sales: a sale at the shop counter. */
export class CreateSaleDto {
  @IsArray()
  @ArrayMinSize(1, { message: 'Add at least one book' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SaleItemDto)
  items: SaleItemDto[];

  /** Paid at the counter. The shop's card terminal handles the card itself. */
  @IsIn(SALE_PAYMENT_METHODS)
  paymentMethod: SalePaymentMethod;
}
