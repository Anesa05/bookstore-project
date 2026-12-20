import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useWishlist } from './wishlistContext'

/**
 * A heart that saves a book for later. `compact` is the round icon on book cards;
 * otherwise it is a text button for the book page. Guests are sent to log in first.
 */
export function WishlistButton({
  bookId,
  title,
  compact = false,
}: {
  bookId: number
  title: string
  compact?: boolean
}) {
  const { user } = useAuth()
  const { savedIds, toggle } = useWishlist()
  const navigate = useNavigate()
  const location = useLocation()
  const [error, setError] = useState<string | null>(null)
  const saved = savedIds.has(bookId)

  async function onClick() {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    setError(null)
    try {
      await toggle(bookId)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update your wishlist')
    }
  }

  const label = saved ? `Remove ${title} from your wishlist` : `Save ${title} to your wishlist`
  if (compact) {
    return (
      <button
        type="button"
        className={saved ? 'heart-btn saved' : 'heart-btn'}
        onClick={onClick}
        aria-pressed={saved}
        aria-label={label}
        title={error ?? label}
      >
        {saved ? '♥' : '♡'}
      </button>
    )
  }
  return (
    <div className="add-wrap">
      <button type="button" className={saved ? 'wish-btn saved' : 'wish-btn'} onClick={onClick} aria-pressed={saved}>
        {saved ? '♥ Saved to your wishlist' : '♡ Save for later'}
      </button>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
