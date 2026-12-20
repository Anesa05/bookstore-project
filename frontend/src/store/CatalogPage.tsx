import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { api, type Book, type Genre, type Page } from '../api'
import { useList } from '../hooks/useList'
import { BookCard } from './BookCard'
import { usePageTitle } from '../PageTitle'

const PAGE_SIZE = 12
const SORTS = [
  { value: 'title', label: 'Title A–Z' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'newest', label: 'Newest first' },
]

/**
 * The shop home: a grid of books with filters. Every filter lives in the URL
 * (?search=&genre=&minPrice=&maxPrice=&sort=&page=), so a filtered page can be
 * shared, bookmarked, and the back button works.
 */
export function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const genres = useList<Genre>('/genres')
  const [data, setData] = useState<Page<Book> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const search = params.get('search') ?? ''
  const genre = params.get('genre') ?? ''
  const sort = params.get('sort') ?? 'title'
  const page = Number(params.get('page') ?? 1)
  const queryString = params.toString()

  useEffect(() => {
    let cancelled = false
    const q = new URLSearchParams(queryString)
    q.set('pageSize', String(PAGE_SIZE))
    api<Page<Book>>(`/books?${q}`)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [queryString])

  /** Change some filters; any change except the page itself goes back to page 1. */
  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next)
    if ('page' in changes) window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1
  const hasFilters = !!(search || genre || params.get('minPrice') || params.get('maxPrice'))

  usePageTitle('Shop')

  return (
    <>
      <section className="hero">
        <h1>{search ? `Results for “${search}”` : 'Find your next favourite book'}</h1>
        <p className="muted">Order online for delivery, or pick it up from our shop.</p>
      </section>

      <div className="catalog">
        <aside className="filters card">
          <label>
            Genre
            <select value={genre} onChange={(e) => update({ genre: e.target.value })}>
              <option value="">All genres</option>
              {genres.items?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          <div>
            <span className="filter-label">Price (€)</span>
            <div className="price-row">
              <input
                type="number"
                min={0}
                placeholder="Min"
                aria-label="Minimum price"
                // key resets the field when the URL changes (e.g. "Clear filters")
                key={`min-${params.get('minPrice')}`}
                defaultValue={params.get('minPrice') ?? ''}
                onBlur={(e) => update({ minPrice: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && update({ minPrice: e.currentTarget.value })}
              />
              <span className="muted">–</span>
              <input
                type="number"
                min={0}
                placeholder="Max"
                aria-label="Maximum price"
                key={`max-${params.get('maxPrice')}`}
                defaultValue={params.get('maxPrice') ?? ''}
                onBlur={(e) => update({ maxPrice: e.target.value })}
                onKeyDown={(e) => e.key === 'Enter' && update({ maxPrice: e.currentTarget.value })}
              />
            </div>
          </div>
          <label>
            Sort by
            <select value={sort} onChange={(e) => update({ sort: e.target.value === 'title' ? '' : e.target.value })}>
              {SORTS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          {hasFilters && (
            <button className="secondary" onClick={() => setParams(sort === 'title' ? {} : { sort })}>
              Clear filters
            </button>
          )}
        </aside>

        <section>
          {error && <p className="error">Could not load books: {error}</p>}
          {!data && !error && <p className="muted">Loading books…</p>}
          {data && (
            <p className="muted small results-count">
              {data.total} book{data.total === 1 ? '' : 's'}
            </p>
          )}
          {data?.total === 0 && (
            <div className="card empty">
              <p>No books match these filters.</p>
              <button className="secondary" onClick={() => setParams({})}>
                Show all books
              </button>
            </div>
          )}
          {data && data.total > 0 && (
            <>
              <div className="book-grid">
                {data.items.map((b) => (
                  <BookCard key={b.id} book={b} />
                ))}
              </div>
              {pages > 1 && (
                <div className="pager">
                  <button className="secondary" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                    ← Previous
                  </button>
                  <span className="muted small">
                    Page {page} of {pages}
                  </span>
                  <button
                    className="secondary"
                    disabled={page >= pages}
                    onClick={() => update({ page: String(page + 1) })}
                  >
                    Next →
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </>
  )
}
