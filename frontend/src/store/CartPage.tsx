import { useState } from 'react'
import { Link } from 'react-router-dom'
import { formatPrice, type CartLine } from '../api'
import { useAuth } from '../auth/useAuth'
import { BookCover } from './BookCard'
import { useCart } from './cartContext'
import { usePageTitle } from '../PageTitle'

export function CartPage() {
  const { user, loading } = useAuth()
  const { cart } = useCart()

  usePageTitle('Your cart')

  if (loading) return <p className="muted">Loading…</p>
  if (!user) {
    return (
      <div className="card empty">
        <h1>Your cart</h1>
        <p className="muted">Log in to see your cart. It is saved to your account.</p>
        <Link className="button" to="/login?next=/cart">
          Log in
        </Link>
      </div>
    )
  }
  if (!cart) return <p className="muted">Loading your cart…</p>
  if (cart.items.length === 0) {
    return (
      <div className="card empty">
        <h1>Your cart is empty</h1>
        <p className="muted">Find something good to read.</p>
        <Link className="button" to="/">
          Browse books
        </Link>
      </div>
    )
  }

  const blocked = cart.items.some((i) => i.notEnoughStock)

  return (
    <>
      <h1>Your cart</h1>
      <div className="cart-layout">
        <div className="card cart-lines">
          {cart.items.map((line) => (
            <CartRow key={line.id} line={line} />
          ))}
        </div>
        <aside className="card summary">
          <h2>Summary</h2>
          <div className="summary-row">
            <span>
              {cart.count} item{cart.count === 1 ? '' : 's'}
            </span>
            <strong>{formatPrice(cart.subtotal)}</strong>
          </div>
          <p className="muted small">Delivery or in-store pickup is chosen at checkout.</p>
          {blocked && <p className="error small">Some books have fewer copies left. Lower their quantity first.</p>}
          {blocked ? (
            <button disabled>Go to checkout</button>
          ) : (
            <Link className="button" to="/checkout">
              Go to checkout
            </Link>
          )}
          <Link to="/" className="small center-text">
            Continue shopping
          </Link>
        </aside>
      </div>
    </>
  )
}

function CartRow({ line }: { line: CartLine }) {
  const { setQuantity, remove } = useCart()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong')
    } finally {
      setBusy(false)
    }
  }

  const { book } = line
  return (
    <div className="cart-row">
      <Link to={`/books/${book.id}`} className="cart-cover">
        <BookCover book={book} />
      </Link>
      <div className="cart-info">
        <Link to={`/books/${book.id}`} className="strong-link">
          {book.title}
        </Link>
        <div className="muted small">{book.author.name}</div>
        <div className="small">{formatPrice(book.price)} each</div>
        {line.notEnoughStock && (
          <p className="error small">
            Only {book.stock} left{book.stock > 0 ? '' : ': out of stock'}.
          </p>
        )}
        {error && <p className="error small">{error}</p>}
      </div>
      <div className="qty" aria-label={`Quantity of ${book.title}`}>
        <button
          className="secondary"
          aria-label="One less"
          disabled={busy || line.quantity <= 1}
          onClick={() => run(() => setQuantity(line.id, line.quantity - 1))}
        >
          −
        </button>
        <span>{line.quantity}</span>
        <button
          className="secondary"
          aria-label="One more"
          disabled={busy || line.quantity >= book.stock}
          onClick={() => run(() => setQuantity(line.id, line.quantity + 1))}
        >
          +
        </button>
      </div>
      <div className="cart-line-total">
        <strong>{formatPrice(line.lineTotal)}</strong>
        <button className="link-danger" disabled={busy} onClick={() => run(() => remove(line.id))}>
          Remove
        </button>
      </div>
    </div>
  )
}
