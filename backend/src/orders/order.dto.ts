import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsObject,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  MinLength,
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { Fulfillment, Order, OrderStatus } from './order.entity.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class ShippingAddressDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Full name is required' })
  @MaxLength(100)
  fullName: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Street is required' })
  @MaxLength(200)
  street: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'City is required' })
  @MaxLength(100)
  city: string;

  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Postal code is required' })
  @MaxLength(20)
  postalCode: string;

  @Transform(trim)
  @IsString()
  @MinLength(2, { message: 'Country is required' })
  @MaxLength(60)
  country: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(30)
  phone?: string;
}

export class CardDto {
  @IsString()
  @Matches(/^[\d\s-]{12,23}$/, { message: 'Card number is not valid' })
  cardNumber: string;

  @IsString()
  @Matches(/^\d{2}\/\d{2}$/, { message: 'Expiry must look like MM/YY' })
  expiry: string;

  @IsString()
  @Matches(/^\d{3,4}$/, { message: 'CVC must be 3 or 4 digits' })
  cvc: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'Name on card is required' })
  @MaxLength(100)
  nameOnCard: string;
}

/** Body for POST /api/orders (checkout). The books come from the user's cart. */
export class CheckoutDto {
  @IsEnum(Fulfillment)
  fulfillment: Fulfillment;

  /** Required for home delivery, ignored for pickup. */
  @ValidateIf((o: CheckoutDto) => o.fulfillment === Fulfillment.DELIVERY)
  @IsObject({ message: 'A shipping address is required for delivery' })
  @ValidateNested()
  @Type(() => ShippingAddressDto)
  shippingAddress?: ShippingAddressDto;

  @IsObject()
  @ValidateNested()
  @Type(() => CardDto)
  payment: CardDto;
}

export interface OrderView {
  id: number;
  channel: Order['channel'];
  fulfillment: Order['fulfillment'];
  status: OrderStatus;
  total: number;
  shippingAddress: Order['shippingAddress'];
  paymentBrand: string | null;
  paymentLast4: string | null;
  createdAt: Date;
  /** Admin views only: who placed it (null for walk-in sales). */
  customer?: { id: number; name: string; email: string } | null;
  /** Admin views only: the statuses this order can move to next. */
  nextStatuses?: OrderStatus[];
  items: {
    id: number;
    bookId: number;
    title: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
    coverUrl: string | null;
  }[];
}
