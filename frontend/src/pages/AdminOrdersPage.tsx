import { useCallback, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { api, formatDate, formatPrice, statusLabel, type Order, type OrderStatus, type Page } from '../api'
import { OrderStatusPill } from '../store/OrderStatusPill'
import { usePageTitle } from '../PageTitle'

const STATUSES = Object.keys(statusLabel) as OrderStatus[]

/** All orders, newest first. Filters live in the URL, so Back and reload keep them. */
export function AdminOrdersPage() {
  const [params, setParams] = useSearchParams()
  const status = params.get('status') ?? ''
  const channel = params.get('channel') ?? ''
  const query = params.get('search') ?? ''
  const page = Number(params.get('page') ?? 1)
  const [search, setSearch] = useState(query)
  // When the URL changes from outside (Back button, a link), show its search in the box
  const [seenQuery, setSeenQuery] = useState(query)
  usePageTitle('Orders · Admin')

  if (query !== seenQuery) {
    setSeenQuery(query)
    if (search.trim() !== query) setSearch(query)
  }
  const [data, setData] = useState<Page<Order> | null>(null)
  const [error, setError] = useState<string | null>(null)

  // Changing a filter goes back to page 1
  const update = useCallback(
    (changes: Record<string, string>) =>
      setParams((prev) => {
        const next = new URLSearchParams(prev)
        for (const [k, v] of Object.entries(changes)) {
          if (v) next.set(k, v)
          else next.delete(k)
        }
        if (!('page' in changes)) next.delete('page')
        return next
      }),
    [setParams],
  )

  // Search once typing pauses
  useEffect(() => {
    const t = setTimeout(() => {
      if (search.trim() !== query) update({ search: search.trim() })
    }, 300)
    return () => clearTimeout(t)
  }, [search, query, update])

  useEffect(() => {
    let cancelled = false
    const q = new URLSearchParams({ page: String(page), pageSize: '20' })
    if (status) q.set('status', status)
    if (channel) q.set('channel', channel)
    if (query) q.set('search', query)
    api<Page<Order>>(`/admin/orders?${q}`)
      .then((d) => {
        if (cancelled) return
        setData(d)
        setError(null)
      })
      .catch((e: Error) => !cancelled && setError(e.message))
    return () => {
      cancelled = true
    }
  }, [status, channel, query, page])

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1

  return (
    <>
      <div className="page-head">
        <h1>Orders</h1>
      </div>
      <div className="card">
        <div className="toolbar">
          <input
            className="search"
            type="search"
            placeholder="Order number, customer name or email…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <select value={status} onChange={(e) => update({ status: e.target.value })} aria-label="Status">
            <option value="">All statuses</option>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {statusLabel[s]}
              </option>
            ))}
          </select>
          <select value={channel} onChange={(e) => update({ channel: e.target.value })} aria-label="Channel">
            <option value="">Online and in store</option>
            <option value="ONLINE">Online</option>
            <option value="IN_STORE">In store</option>
          </select>
        </div>
        {error && <p className="error">{error}</p>}
        {!data && !error && <p className="muted">Loading…</p>}
        {data?.total === 0 && <p className="muted">No orders match.</p>}
        {data && data.total > 0 && (
          <>
            <table>
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>How</th>
                  <th>Status</th>
                  <th className="right">Total</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((o) => (
                  <tr key={o.id}>
                    <td>
                      <Link to={`/admin/orders/${o.id}`} className="strong-link">
                        #{o.id}
                      </Link>
                      <div className="muted small nowrap">{formatDate(o.createdAt)}</div>
                    </td>
                    <td>
                      {o.customer ? (
                        <>
                          {o.customer.name}
                          <div className="muted small">{o.customer.email}</div>
                        </>
                      ) : (
                        <span className="muted">Walk-in</span>
                      )}
                    </td>
                    <td className="small">
                      {o.channel === 'IN_STORE' ? '🏬 In store' : o.fulfillment === 'DELIVERY' ? '🚚 Delivery' : '🏬 Pickup'}
                    </td>
                    <td>
                      <OrderStatusPill status={o.status} />
                    </td>
                    <td className="right nowrap">{formatPrice(o.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="pager">
              <span className="muted small">
                {data.total} order{data.total === 1 ? '' : 's'} · page {page} of {pages}
              </span>
              <div className="actions">
                <button className="secondary small-btn" disabled={page <= 1} onClick={() => update({ page: String(page - 1) })}>
                  ← Previous
                </button>
                <button
                  className="secondary small-btn"
                  disabled={page >= pages}
                  onClick={() => update({ page: String(page + 1) })}
                >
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
