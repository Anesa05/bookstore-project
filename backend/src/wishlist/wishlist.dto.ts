/** One saved book, with what the wishlist page needs to show it. */
export interface WishlistEntry {
  addedAt: Date;
  book: {
    id: number;
    title: string;
    price: number;
    stock: number;
    lowStockThreshold: number;
    coverUrl: string | null;
    author: { id: number; name: string };
  };
}

export interface WishlistView {
  items: WishlistEntry[];
  /** Just the ids, so the shop can show a filled heart on each saved book. */
  bookIds: number[];
}
