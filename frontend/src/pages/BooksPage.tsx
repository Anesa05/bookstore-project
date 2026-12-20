import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatPrice, isLowStock, type Book, type Page } from '../api'
import { usePageTitle } from '../PageTitle'

const PAGE_SIZE = 20

export function BooksPage() {
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [data, setData] = useState<Page<Book> | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  // Wait until typing pauses before searching, so we don't send a request per key
  useEffect(() => {
    const t = setTimeout(() => {
      setQuery(search.trim())
      setPage(1)
    }, 300)
    return () => clearTimeout(t)
  }, [search])

  useEffect(() => {
    let cancelled = false
    const params = new URLSearchParams({ page: String(page), pageSize: String(PAGE_SIZE) })
    if (query) params.set('search', query)
    api<Page<Book>>(`/books?${params}`)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    // Ignore answers that arrive after a newer search started
    return () => {
      cancelled = true
    }
  }, [query, page, reloadKey])

  async function remove(book: Book) {
    if (!confirm(`Delete "${book.title}"? Its stock history is deleted too.`)) return
    try {
      await api(`/books/${book.id}`, { method: 'DELETE' })
      setReloadKey((k) => k + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  usePageTitle('Books · Admin')

  return (
    <>
      <div className="page-head">
        <h1>Books</h1>
        <Link className="button" to="/admin/books/new">
          + New book
        </Link>
      </div>

      <div className="card">
        <input
          className="search"
          type="search"
          placeholder="Search by title or author…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {error && <p className="error">{error}</p>}
        {!data && !error && <p className="muted">Loading…</p>}
        {data?.total === 0 && (
          <p className="muted">{query ? `No books match “${query}”.` : 'No books yet. Add the first one.'}</p>
        )}
        {data && data.total > 0 && (
          <>
            <table>
              <thead>
                <tr>
                  <th></th>
                  <th>Title</th>
                  <th>Genre</th>
                  <th>Shelf</th>
                  <th className="right">Price</th>
                  <th className="right">Stock</th>
                  <th className="right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((b) => (
                  <tr key={b.id}>
                    <td>
                      {b.coverUrl ? <img className="thumb" src={b.coverUrl} alt="" loading="lazy" /> : <div className="thumb" />}
                    </td>
                    <td>
                      <Link to={`/admin/books/${b.id}/edit`} className="strong-link">
                        {b.title}
                      </Link>
                      <div className="muted small">{b.author.name}</div>
                    </td>
                    <td className="small">{b.genre.name}</td>
                    <td className="small nowrap">{b.shelfLocation ?? '—'}</td>
                    <td className="right nowrap">{formatPrice(b.price)}</td>
                    <td className="right nowrap">
                      {b.stock}
                      {isLowStock(b) && (
                        <span className={`badge ${b.stock === 0 ? 'out' : 'low'}`}>{b.stock === 0 ? 'out' : 'low'}</span>
                      )}
                    </td>
                    <td className="right row-actions">
                      <Link className="button secondary small-btn" to={`/admin/books/${b.id}/stock`}>
                        Stock
                      </Link>
                      <Link className="button secondary small-btn" to={`/admin/books/${b.id}/edit`}>
                        Edit
                      </Link>
                      <button className="danger small-btn" onClick={() => remove(b)}>
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pager">
              <span className="muted small">
                {data.total} book{data.total === 1 ? '' : 's'} · page {page} of {pages}
              </span>
              <div className="actions">
                <button className="secondary small-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
                  ← Previous
                </button>
                <button className="secondary small-btn" disabled={page >= pages} onClick={() => setPage(page + 1)}>
                  Next →
                </button>
              </div>
            </div>
          </>
        )}
      </div>
    </>
  )
}
