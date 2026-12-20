import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api, formatDate, formatPrice, type Wishlist } from '../api'
import { useAuth } from '../auth/useAuth'
import { usePageTitle } from '../PageTitle'
import { AddToCartButton } from './AddToCartButton'
import { BookCover } from './BookCard'
import { StockLabel } from './StockLabel'
import { useWishlist } from './wishlistContext'

/** /wishlist: the books the customer saved for later. */
export function WishlistPage() {
  const { user, loading } = useAuth()
  const { savedIds, toggle } = useWishlist()
  const [wishlist, setWishlist] = useState<Wishlist | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    api<Wishlist>('/wishlist')
      .then(setWishlist)
      .catch((err: Error) => setError(err.message))
  }, [user])

  usePageTitle('Wishlist')

  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <Navigate to="/login?next=/wishlist" replace />
  if (error) return <p className="error">{error}</p>
  if (!wishlist) return <p className="muted">Loading your wishlist…</p>

  // A book removed here disappears at once (the shared heart state says so)
  const items = wishlist.items.filter((i) => savedIds.has(i.book.id))
  if (items.length === 0) {
    return (
      <div className="card empty">
        <h1>Your wishlist is empty</h1>
        <p className="muted">Tap the ♡ on any book to save it for later.</p>
        <Link to="/" className="button">
          Browse books
        </Link>
      </div>
    )
  }

  return (
    <>
      <h1>Wishlist</h1>
      <p className="muted">
        {items.length} {items.length === 1 ? 'book' : 'books'} saved for later
      </p>
      <div className="card">
        {items.map(({ book, addedAt }) => (
          <div className="wish-row" key={book.id}>
            <Link to={`/books/${book.id}`} className="cart-cover">
              <BookCover book={book} />
            </Link>
            <div>
              <Link to={`/books/${book.id}`} className="strong-link">
                {book.title}
              </Link>
              <div className="muted small">{book.author.name}</div>
              <div className="small muted">Saved {formatDate(addedAt)}</div>
            </div>
            <div className="wish-price">
              <strong>{formatPrice(book.price)}</strong>
              <StockLabel book={book} />
            </div>
            <div className="wish-actions">
              <AddToCartButton book={book} />
              <button type="button" className="link-btn small" onClick={() => void toggle(book.id).catch(() => {})}>
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  )
}
