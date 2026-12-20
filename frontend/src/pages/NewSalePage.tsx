import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { api, formatPrice, type Book, type Order, type Page } from '../api'
import { usePageTitle } from '../PageTitle'

interface BasketLine {
  book: Book
  quantity: number
}

/** The shop's till: find books, build a basket, take the payment. */
export function NewSalePage() {
  const navigate = useNavigate()
  const [search, setSearch] = useState('')
  const [results, setResults] = useState<Book[] | null>(null)
  const [basket, setBasket] = useState<BasketLine[]>([])
  const [paymentMethod, setPaymentMethod] = useState<'CASH' | 'CARD'>('CASH')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Search as you type (after a short pause). Empty box: show nothing.
  useEffect(() => {
    const q = search.trim()
    let cancelled = false
    const t = setTimeout(() => {
      if (!q) {
        setResults(null)
        return
      }
      api<Page<Book>>(`/books?search=${encodeURIComponent(q)}&pageSize=8`)
        .then((page) => !cancelled && setResults(page.items))
        .catch((e: Error) => !cancelled && setError(e.message))
    }, 250)
    return () => {
      cancelled = true
      clearTimeout(t)
    }
  }, [search])

  const inBasket = (id: number) => basket.find((l) => l.book.id === id)?.quantity ?? 0

  function add(book: Book) {
    setError(null)
    setBasket((lines) => {
      const line = lines.find((l) => l.book.id === book.id)
      if (!line) return [...lines, { book, quantity: 1 }]
      return lines.map((l) => (l.book.id === book.id ? { ...l, quantity: Math.min(l.quantity + 1, book.stock) } : l))
    })
  }

  function setQuantity(id: number, quantity: number) {
    setBasket((lines) =>
      quantity <= 0 ? lines.filter((l) => l.book.id !== id) : lines.map((l) => (l.book.id === id ? { ...l, quantity } : l)),
    )
  }

  // Add up in cents, like the server
  const totalCents = basket.reduce((sum, l) => sum + Math.round(l.book.price * 100) * l.quantity, 0)
  const count = basket.reduce((n, l) => n + l.quantity, 0)

  async function completeSale() {
    setBusy(true)
    setError(null)
    try {
      const order = await api<Order>('/admin/sales', {
        method: 'POST',
        body: JSON.stringify({
          items: basket.map((l) => ({ bookId: l.book.id, quantity: l.quantity })),
          paymentMethod,
        }),
      })
      navigate(`/admin/orders/${order.id}?sold=1`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not complete the sale')
      setBusy(false)
    }
  }

  usePageTitle('New sale · Admin')

  return (
    <>
      <div className="page-head">
        <h1>New sale</h1>
        <span className="muted small">For customers in the shop</span>
      </div>
      <div className="pos">
        <div className="card">
          <input
            className="search"
            type="search"
            placeholder="Search a title or author…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            autoFocus
          />
          {!results && <p className="muted small">Type to find a book. Its shelf is shown so you can fetch it.</p>}
          {results?.length === 0 && <p className="muted">No books match.</p>}
          {results && results.length > 0 && (
            <ul className="pos-results">
              {results.map((b) => {
                const left = b.stock - inBasket(b.id)
                return (
                  <li key={b.id}>
                    {b.coverUrl ? <img className="thumb" src={b.coverUrl} alt="" /> : <div className="thumb" />}
                    <div className="pos-book">
                      <strong>{b.title}</strong>
                      <span className="muted small">{b.author.name}</span>
                      <span className="small">
                        📍 {b.shelfLocation ?? 'No shelf set'} · {b.stock} in stock
                      </span>
                    </div>
                    <span className="nowrap">{formatPrice(b.price)}</span>
                    <button className="small-btn" disabled={left <= 0} onClick={() => add(b)}>
                      {b.stock === 0 ? 'Out of stock' : left <= 0 ? 'All in basket' : 'Add'}
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </div>

        <aside className="card summary">
          <h2>Basket</h2>
          {basket.length === 0 ? (
            <p className="muted small">Empty. Add books from the search.</p>
          ) : (
            <ul className="pos-basket">
              {basket.map((l) => (
                <li key={l.book.id}>
                  <div>
                    <div className="small strong">{l.book.title}</div>
                    <div className="muted small">
                      📍 {l.book.shelfLocation ?? '—'} · {formatPrice(l.book.price)}
                    </div>
                  </div>
                  <div className="qty">
                    <button className="secondary" aria-label="One less" onClick={() => setQuantity(l.book.id, l.quantity - 1)}>
                      −
                    </button>
                    <span>{l.quantity}</span>
                    <button
                      className="secondary"
                      aria-label="One more"
                      disabled={l.quantity >= l.book.stock}
                      onClick={() => setQuantity(l.book.id, l.quantity + 1)}
                    >
                      +
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          <div className="summary-row total">
            <span>
              Total{count > 0 && ` (${count} book${count === 1 ? '' : 's'})`}
            </span>
            <strong>{formatPrice(totalCents / 100)}</strong>
          </div>
          <div className="choice-row compact" role="radiogroup" aria-label="Payment">
            {(['CASH', 'CARD'] as const).map((m) => (
              <label key={m} className={`choice ${paymentMethod === m ? 'selected' : ''}`}>
                <input type="radio" name="pay" checked={paymentMethod === m} onChange={() => setPaymentMethod(m)} />
                <strong>{m === 'CASH' ? '💶 Cash' : '💳 Card'}</strong>
              </label>
            ))}
          </div>
          {error && (
            <p className="error small" role="alert">
              {error}
            </p>
          )}
          <button disabled={busy || basket.length === 0} onClick={completeSale}>
            {busy ? 'Saving…' : `Complete sale · ${formatPrice(totalCents / 100)}`}
          </button>
        </aside>
      </div>
    </>
  )
}
