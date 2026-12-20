import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { api, isLowStock, type Book, type StockMovement, type StockReason } from '../api'
import { usePageTitle } from '../PageTitle'

type ManualReason = Exclude<StockReason, 'SALE'>

const reasonLabels: Record<StockReason, string> = {
  DELIVERY: 'Delivery',
  SALE: 'Sale',
  CORRECTION: 'Correction',
  RETURN: 'Return',
}

const reasonHelp: Record<ManualReason, string> = {
  DELIVERY: 'New copies arrived from a supplier.',
  RETURN: 'A customer brought copies back.',
  CORRECTION: 'The shelf count differs from the system (lost, damaged or miscounted).',
}

/** /admin/books/:id/stock: current stock, a form to log a change, and the full history. */
export function BookStockPage() {
  const { id } = useParams()
  const [book, setBook] = useState<Book | null>(null)
  const [history, setHistory] = useState<StockMovement[] | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)

  const [reason, setReason] = useState<ManualReason>('DELIVERY')
  const [direction, setDirection] = useState<'add' | 'remove'>('add')
  const [quantity, setQuantity] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [saved, setSaved] = useState<string | null>(null)

  const load = useCallback(
    () =>
      Promise.all([
        api<Book>(`/books/${id}`),
        api<StockMovement[]>(`/admin/books/${id}/stock-movements`),
      ])
        .then(([b, h]) => {
          setBook(b)
          setHistory(h)
        })
        .catch((e: Error) => setLoadError(e.message)),
    [id],
  )

  useEffect(() => {
    void load()
  }, [load])

  // Deliveries and returns always add copies; only a correction can remove them
  const removing = reason === 'CORRECTION' && direction === 'remove'

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFormError(null)
    setSaved(null)
    const qty = Number(quantity)
    try {
      const res = await api<{ stock: number }>(`/admin/books/${id}/stock`, {
        method: 'POST',
        body: JSON.stringify({ change: removing ? -qty : qty, reason, note: note.trim() || undefined }),
      })
      setSaved(`Saved. Stock is now ${res.stock}.`)
      setQuantity('')
      setNote('')
      await load()
    } catch (err) {
      // e.g. 409 "Not enough stock: 2 left, cannot remove 5"
      setFormError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  usePageTitle(`Stock: ${book?.title ?? 'book'} · Admin`)

  if (loadError) {
    return (
      <>
        <h1>Stock</h1>
        <p className="error">{loadError}</p>
        <Link to="/admin/books">← Back to books</Link>
      </>
    )
  }
  if (!book || !history) return <p className="muted">Loading…</p>

  return (
    <>
      <Link to="/admin/books" className="muted small">
        ← Back to books
      </Link>
      <div className="page-head">
        <h1>Stock: {book.title}</h1>
        <Link className="button secondary" to={`/admin/books/${book.id}/edit`}>
          Edit book
        </Link>
      </div>

      <div className="stats">
        <div className="card stat">
          <span className="muted small">In stock</span>
          <strong>
            {book.stock}
            {isLowStock(book) && (
              <span className={`badge ${book.stock === 0 ? 'out' : 'low'}`}>{book.stock === 0 ? 'out' : 'low'}</span>
            )}
          </strong>
        </div>
        <div className="card stat">
          <span className="muted small">Low-stock alert below</span>
          <strong>{book.lowStockThreshold}</strong>
        </div>
        <div className="card stat">
          <span className="muted small">Shelf</span>
          <strong>{book.shelfLocation ?? '—'}</strong>
        </div>
      </div>

      <form className="card form" onSubmit={onSubmit}>
        <h2>Log a stock change</h2>
        <div className="grid-2">
          <label>
            Reason
            <select value={reason} onChange={(e) => setReason(e.target.value as ManualReason)}>
              <option value="DELIVERY">Delivery</option>
              <option value="RETURN">Return</option>
              <option value="CORRECTION">Correction</option>
            </select>
            <span className="muted small">{reasonHelp[reason]}</span>
          </label>
          <label>
            Copies
            <div className="qty-row">
              {reason === 'CORRECTION' && (
                <select
                  value={direction}
                  onChange={(e) => setDirection(e.target.value as 'add' | 'remove')}
                  aria-label="Add or remove"
                >
                  <option value="add">Add</option>
                  <option value="remove">Remove</option>
                </select>
              )}
              <input
                type="number"
                min={1}
                max={removing ? book.stock : 100000}
                step={1}
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
              />
            </div>
          </label>
          <label className="span-2">
            <span>
              Note <span className="muted small">(optional)</span>
            </span>
            <input
              value={note}
              onChange={(e) => setNote(e.target.value)}
              maxLength={255}
              placeholder="e.g. Invoice 1043 from Penguin"
            />
          </label>
        </div>
        {formError && <p className="error">{formError}</p>}
        {saved && <p className="success">{saved}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Saving…' : removing ? 'Remove copies' : 'Add copies'}
          </button>
        </div>
      </form>

      <div className="card">
        <h2>History</h2>
        {history.length === 0 ? (
          <p className="muted">No stock changes yet.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Reason</th>
                <th className="right">Change</th>
                <th className="right">Stock after</th>
                <th>By</th>
                <th>Note</th>
              </tr>
            </thead>
            <tbody>
              {history.map((m) => (
                <tr key={m.id}>
                  <td className="small nowrap">{new Date(m.createdAt).toLocaleString()}</td>
                  <td>
                    <span className={`pill reason-${m.reason.toLowerCase()}`}>{reasonLabels[m.reason]}</span>
                  </td>
                  <td className={`right strong ${m.change > 0 ? 'plus' : 'minus'}`}>
                    {m.change > 0 ? `+${m.change}` : m.change}
                  </td>
                  <td className="right">{m.stockAfter}</td>
                  <td className="small">{m.user?.name ?? <span className="muted">System</span>}</td>
                  <td className="small muted">{m.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
