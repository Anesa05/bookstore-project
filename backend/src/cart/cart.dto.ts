import { IsInt, IsOptional, Max, Min } from 'class-validator';

/** The most copies of one book a customer can order at once. */
export const MAX_COPIES = 100;

export class AddToCartDto {
  @IsInt()
  bookId: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(MAX_COPIES)
  quantity?: number;
}

export class UpdateCartItemDto {
  @IsInt()
  @Min(1)
  @Max(MAX_COPIES)
  quantity: number;
}

export interface CartLine {
  id: number;
  quantity: number;
  lineTotal: number;
  /** True if the shop now has fewer copies than this line asks for. */
  notEnoughStock: boolean;
  book: {
    id: number;
    title: string;
    price: number;
    stock: number;
    coverUrl: string | null;
    author: { id: number; name: string };
  };
}

export interface CartView {
  items: CartLine[];
  /** Number of copies in the cart (for the header badge). */
  count: number;
  subtotal: number;
}
