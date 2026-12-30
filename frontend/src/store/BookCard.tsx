import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice, type Book } from '../api'
import { AddToCartButton } from './AddToCartButton'
import { StockLabel } from './StockLabel'
import { WishlistButton } from './WishlistButton'

/**
 * A book's cover. Photos come from another website and can be slow or missing,
 * so a plain cover with the title is always there, and the photo loads on top.
 */
export function BookCover({ book, className = '' }: { book: Pick<Book, 'coverUrl' | 'title'>; className?: string }) {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null)
  return (
    <div className={`cover ${className}`} role="img" aria-label={`Cover of ${book.title}`}>
      <span className="cover-title" aria-hidden="true">
        {book.title}
      </span>
      {book.coverUrl && book.coverUrl !== brokenUrl && (
        <img src={book.coverUrl} alt="" loading="lazy" onError={() => setBrokenUrl(book.coverUrl)} />
      )}
    </div>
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
