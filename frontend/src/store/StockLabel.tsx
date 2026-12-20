import type { Book } from '../api'

/** "In stock", "Only 2 left" or "Out of stock", in the shop's words. */
export function StockLabel({ book }: { book: Pick<Book, 'stock' | 'lowStockThreshold'> }) {
  if (book.stock === 0) return <span className="stock-label out">Out of stock</span>
  if (book.stock < book.lowStockThreshold) {
    return <span className="stock-label low">Only {book.stock} left</span>
  }
  return <span className="stock-label in">In stock</span>
}
