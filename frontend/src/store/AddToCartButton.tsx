import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { Book } from '../api'
import { useAuth } from '../auth/useAuth'
import { useCart } from './cartContext'

/** Adds one copy. Guests are sent to log in first, then come back here. */
export function AddToCartButton({ book, big = false }: { book: Pick<Book, 'id' | 'stock'>; big?: boolean }) {
  const { user } = useAuth()
  const { add } = useCart()
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState<'idle' | 'busy' | 'added'>('idle')
  const [error, setError] = useState<string | null>(null)

  if (book.stock === 0) {
    return (
      <button className={big ? 'add-btn big' : 'add-btn'} disabled>
        Out of stock
      </button>
    )
  }

  async function onClick() {
    if (!user) {
      navigate(`/login?next=${encodeURIComponent(location.pathname + location.search)}`)
      return
    }
    setState('busy')
    setError(null)
    try {
      await add(book.id)
      setState('added')
      setTimeout(() => setState('idle'), 1500)
    } catch (err) {
      // e.g. 409 "Only 2 copies of … in stock"
      setError(err instanceof Error ? err.message : 'Could not add to cart')
      setState('idle')
    }
  }

  return (
    <div className="add-wrap">
      <button className={big ? 'add-btn big' : 'add-btn'} onClick={onClick} disabled={state === 'busy'}>
        {state === 'busy' ? 'Adding…' : state === 'added' ? 'Added ✓' : 'Add to cart'}
      </button>
      {error && <p className="error small">{error}</p>}
    </div>
  )
}
