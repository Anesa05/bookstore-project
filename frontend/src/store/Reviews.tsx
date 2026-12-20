import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { api, formatDate, type ReviewSummary } from '../api'
import { useAuth } from '../auth/useAuth'
import { Stars } from './Stars'

const ratingWords = ['', 'Poor', 'Not great', 'Good', 'Very good', 'Excellent']

export function Reviews({ bookId }: { bookId: number }) {
  const { user } = useAuth()
  const [data, setData] = useState<ReviewSummary | null>(null)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    () =>
      api<ReviewSummary>(`/books/${bookId}/reviews`)
        .then(setData)
        .catch((e: Error) => setError(e.message)),
    [bookId],
  )

  useEffect(() => {
    void load()
  }, [load])

  async function remove(reviewId: number) {
    if (!confirm('Delete this review?')) return
    try {
      await api(`/books/${bookId}/reviews/${reviewId}`, { method: 'DELETE' })
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  if (!data) {
    return (
      <section className="card reviews">
        <h2>Reviews</h2>
        {error ? <p className="error">{error}</p> : <p className="muted">Loading reviews…</p>}
      </section>
    )
  }

  const mine = user ? data.items.find((r) => r.user.id === user.id) : undefined

  return (
    <section className="card reviews" id="reviews">
      <h2>Reviews</h2>
      <div className="reviews-layout">
        <div className="reviews-summary">
          {data.average === null ? (
            <p className="muted">No reviews yet.</p>
          ) : (
            <>
              <div className="big-rating">{data.average.toFixed(1)}</div>
              <Stars rating={data.average} size="big" />
              <div className="muted small">
                {data.count} review{data.count === 1 ? '' : 's'}
              </div>
              <ul className="breakdown">
                {([5, 4, 3, 2, 1] as const).map((n) => (
                  <li key={n}>
                    <span>{n} ★</span>
                    <span className="bar">
                      <span style={{ width: `${(data.breakdown[n] / data.count) * 100}%` }} />
                    </span>
                    <span className="muted">{data.breakdown[n]}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
          <ReviewFormArea bookId={bookId} hasReviewed={!!mine} onSaved={load} />
        </div>

        <div>
          {error && <p className="error">{error}</p>}
          {data.items.length === 0 && <p className="muted">Be the first to share what you thought.</p>}
          <ul className="review-list">
            {data.items.map((r) => (
              <li key={r.id} className={r.id === mine?.id ? 'mine' : ''}>
                <div className="review-head">
                  <Stars rating={r.rating} />
                  <strong>{r.user.name}</strong>
                  {r.verifiedPurchase && <span className="verified">✓ Bought here</span>}
                  {r.id === mine?.id && <span className="pill">Your review</span>}
                  <span className="muted small push-right">{formatDate(r.createdAt)}</span>
                </div>
                {r.comment && <p>{r.comment}</p>}
                {(r.id === mine?.id || user?.role === 'ADMIN') && (
                  <button className="link-danger" onClick={() => remove(r.id)}>
                    Delete
                  </button>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}

/** What the reader sees below the average: a form, a login link, or nothing. */
function ReviewFormArea({ bookId, hasReviewed, onSaved }: { bookId: number; hasReviewed: boolean; onSaved: () => Promise<void> }) {
  const { user } = useAuth()
  const location = useLocation()
  const [rating, setRating] = useState(0)
  const [hover, setHover] = useState(0)
  const [comment, setComment] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!user) {
    return (
      <p className="small">
        <Link to={`/login?next=${encodeURIComponent(location.pathname)}`}>Log in</Link> to write a review.
      </p>
    )
  }
  if (user.role !== 'CUSTOMER') return <p className="muted small">Staff accounts can't write reviews.</p>
  if (hasReviewed) return <p className="muted small">Thanks for your review!</p>

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (!rating) {
      setError('Choose 1 to 5 stars')
      return
    }
    setBusy(true)
    setError(null)
    try {
      await api(`/books/${bookId}/reviews`, { method: 'POST', body: JSON.stringify({ rating, comment }) })
      setRating(0)
      setComment('')
      await onSaved()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save your review')
    } finally {
      setBusy(false)
    }
  }

  const shown = hover || rating
  return (
    <form className="review-form" onSubmit={onSubmit}>
      <h3>Write a review</h3>
      <div className="star-input" role="radiogroup" aria-label="Rating" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            role="radio"
            aria-checked={rating === n}
            aria-label={`${n} star${n === 1 ? '' : 's'}`}
            className={n <= shown ? 'on' : ''}
            onMouseEnter={() => setHover(n)}
            onClick={() => setRating(n)}
          >
            ★
          </button>
        ))}
        <span className="muted small">{ratingWords[shown]}</span>
      </div>
      <textarea
        placeholder="What did you think? (optional)"
        value={comment}
        maxLength={2000}
        rows={4}
        onChange={(e) => setComment(e.target.value)}
      />
      {error && <p className="error small">{error}</p>}
      <button type="submit" disabled={busy}>
        {busy ? 'Saving…' : 'Post review'}
      </button>
    </form>
  )
}
