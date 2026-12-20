import { Link } from 'react-router-dom'
import { formatPrice, type Book } from '../api'
import { AddToCartButton } from './AddToCartButton'
import { StockLabel } from './StockLabel'
import { WishlistButton } from './WishlistButton'

export function BookCover({ book, className = '' }: { book: Pick<Book, 'coverUrl' | 'title'>; className?: string }) {
  return book.coverUrl ? (
    <img className={`cover ${className}`} src={book.coverUrl} alt={`Cover of ${book.title}`} loading="lazy" />
  ) : (
    <div className={`cover cover-placeholder ${className}`}>{book.title}</div>
  )
}

export function BookCard({ book }: { book: Book }) {
  return (
    <div className="book-card">
      <WishlistButton bookId={book.id} title={book.title} compact />
      <Link to={`/books/${book.id}`} className="book-card-link">
        <BookCover book={book} />
        <div className="book-card-body">
          <div className="book-card-title">{book.title}</div>
          <div className="muted small">{book.author.name}</div>
          <div className="book-card-foot">
            <strong>{formatPrice(book.price)}</strong>
            <StockLabel book={book} />
          </div>
        </div>
      </Link>
      <div className="book-card-action">
        <AddToCartButton book={book} />
      </div>
    </div>
  )
}
