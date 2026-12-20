import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, ApiError, formatPrice, type Book } from '../api'
import { AddToCartButton } from './AddToCartButton'
import { WishlistButton } from './WishlistButton'
import { BookCover } from './BookCard'
import { Reviews } from './Reviews'
import { StockLabel } from './StockLabel'
import { usePageTitle } from '../PageTitle'

export function BookPage() {
  const { id } = useParams()
  const [book, setBook] = useState<Book | null>(null)
  const [error, setError] = useState<{ status: number; message: string } | null>(null)

  useEffect(() => {
    let cancelled = false
    api<Book>(`/books/${id}`)
      .then((b) => !cancelled && setBook(b))
      .catch((e: Error) => !cancelled && setError({ status: e instanceof ApiError ? e.status : 0, message: e.message }))
    return () => {
      cancelled = true
    }
  }, [id])

  usePageTitle(book?.title ?? 'Book')

  if (error) {
    return (
      <div className="card empty">
        <h1>{error.status === 404 || error.status === 400 ? 'Book not found' : 'Something went wrong'}</h1>
        <p className="muted">{error.status === 404 || error.status === 400 ? 'This book does not exist or was removed.' : error.message}</p>
        <Link to="/">← Back to all books</Link>
      </div>
    )
  }
  if (!book) return <p className="muted">Loading…</p>

  return (
    <>
      <Link to="/" className="muted small">
        ← All books
      </Link>
      <article className="book-page">
        <BookCover book={book} className="cover-large" />
        <div className="book-info">
          <Link to={`/?genre=${book.genre.id}`} className="genre-link">
            {book.genre.name}
          </Link>
          <h1>{book.title}</h1>
          <p className="book-author">
            by <Link to={`/?search=${encodeURIComponent(book.author.name)}`}>{book.author.name}</Link>
            {book.publishedYear && <span className="muted"> · {book.publishedYear}</span>}
          </p>
          <div className="price-box card">
            <div className="big-price">{formatPrice(book.price)}</div>
            <StockLabel book={book} />
            {book.stock > 0 && book.shelfLocation && (
              <p className="small muted">
                📍 In our shop: shelf <strong>{book.shelfLocation}</strong> (for in-store pickup)
              </p>
            )}
            <AddToCartButton book={book} big />
            <WishlistButton bookId={book.id} title={book.title} />
          </div>
          {book.description && <p className="description">{book.description}</p>}
          <dl className="details">
            <dt>ISBN</dt>
            <dd>{book.isbn}</dd>
            {book.publishedYear && (
              <>
                <dt>Published</dt>
                <dd>{book.publishedYear}</dd>
              </>
            )}
            <dt>Genre</dt>
            <dd>{book.genre.name}</dd>
          </dl>
          {book.author.bio && (
            <div className="about-author">
              <h2>About {book.author.name}</h2>
              <p className="muted">{book.author.bio}</p>
            </div>
          )}
        </div>
      </article>
      <Reviews bookId={book.id} />
    </>
  )
}
