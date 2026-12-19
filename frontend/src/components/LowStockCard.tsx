import { Link } from 'react-router-dom'
import type { Book } from '../api'
import { useList } from '../hooks/useList'

/** Dashboard card: books under their low-stock level, each linking to its stock page. */
export function LowStockCard() {
  const { items: books, error, loading } = useList<Book>('/admin/books/low-stock')

  return (
    <div className="card">
      <h2>
        Low stock {books && books.length > 0 && <span className="badge low">{books.length}</span>}
      </h2>
      {loading && <p className="muted">Loading…</p>}
      {error && <p className="error">Could not load low-stock books: {error}</p>}
      {books?.length === 0 && <p className="muted">All books are above their low-stock level. 👍</p>}
      {books && books.length > 0 && (
        <table>
          <thead>
            <tr>
              <th>Book</th>
              <th>Shelf</th>
              <th className="right">In stock</th>
              <th className="right">Alert below</th>
            </tr>
          </thead>
          <tbody>
            {books.map((b) => (
              <tr key={b.id}>
                <td>
                  <Link to={`/admin/books/${b.id}/stock`} className="strong-link">
                    {b.title}
                  </Link>
                  <div className="muted small">{b.author.name}</div>
                </td>
                <td className="small nowrap">{b.shelfLocation ?? '—'}</td>
                <td className="right">
                  {b.stock}
                  <span className={`badge ${b.stock === 0 ? 'out' : 'low'}`}>{b.stock === 0 ? 'out' : 'low'}</span>
                </td>
                <td className="right muted">{b.lowStockThreshold}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
