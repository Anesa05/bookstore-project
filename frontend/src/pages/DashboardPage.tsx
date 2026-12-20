import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api, formatPrice } from '../api'
import { useAuth } from '../auth/useAuth'
import { LowStockCard } from '../components/LowStockCard'
import { SalesChart, type DayTotal } from '../components/SalesChart'
import { usePageTitle } from '../PageTitle'

interface SalesTotal {
  total: number
  orders: number
}

interface DashboardStats {
  sales: { allTime: SalesTotal; last30Days: SalesTotal }
  byChannel: { ONLINE: SalesTotal; IN_STORE: SalesTotal }
  daily: DayTotal[]
  topBooks: { bookId: number; title: string; coverUrl: string | null; copies: number; revenue: number }[]
  waiting: { pending: number; readyForPickup: number }
  lowStock: number
}

const progress = [
  { done: true, text: 'Backend (NestJS) and frontend (React) set up' },
  { done: true, text: 'MySQL database connected' },
  { done: true, text: 'Admin login with JWT and hashed passwords' },
  { done: true, text: 'Database migrations and demo data' },
  { done: true, text: 'Books, authors, genres and stock history' },
  { done: true, text: 'Admin: books, authors, genres, stock and low-stock alerts' },
  { done: true, text: 'Shop: catalog, book page and sign-up' },
  { done: true, text: 'Cart, checkout and demo payment' },
  { done: true, text: 'Admin: orders and status updates' },
  { done: true, text: 'Walk-in sales in the shop' },
  { done: true, text: 'Reviews and star ratings' },
  { done: true, text: 'Sales dashboard' },
  { done: false, text: 'Validation, tests and polish' },
]

export function DashboardPage() {
  const { user } = useAuth()
  const [stats, setStats] = useState<DashboardStats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<DashboardStats>('/admin/dashboard')
      .then(setStats)
      .catch((e: Error) => setError(e.message))
  }, [])

  const online = stats?.byChannel.ONLINE
  const inStore = stats?.byChannel.IN_STORE
  const channelTotal = (online?.total ?? 0) + (inStore?.total ?? 0)

  usePageTitle('Dashboard · Admin')

  return (
    <>
      <div className="page-head">
        <h1>Welcome, {user?.name}</h1>
        <Link className="button" to="/admin/sales/new">
          🧾 New sale
        </Link>
      </div>
      {error && <p className="error">Could not load the numbers: {error}</p>}
      {!stats && !error && <p className="muted">Loading the numbers…</p>}

      {stats && (
        <>
          <div className="kpis">
            <div className="card kpi">
              <span className="muted small">Sales, last 30 days</span>
              <strong>{formatPrice(stats.sales.last30Days.total)}</strong>
              <span className="muted small">
                {stats.sales.last30Days.orders} order{stats.sales.last30Days.orders === 1 ? '' : 's'}
              </span>
            </div>
            <div className="card kpi">
              <span className="muted small">Sales, all time</span>
              <strong>{formatPrice(stats.sales.allTime.total)}</strong>
              <span className="muted small">
                {stats.sales.allTime.orders} order{stats.sales.allTime.orders === 1 ? '' : 's'}
              </span>
            </div>
            <div className="card kpi">
              <span className="muted small">Share sold online</span>
              <strong>{channelTotal ? Math.round(((online?.total ?? 0) / channelTotal) * 100) : 0}%</strong>
              <span className="muted small">
                {formatPrice(online?.total ?? 0)} online · {formatPrice(inStore?.total ?? 0)} in store
              </span>
            </div>
            <Link className="card kpi kpi-link" to="/admin/orders?status=PENDING">
              <span className="muted small">Orders waiting (pending)</span>
              <strong>{stats.waiting.pending}</strong>
              <span className="muted small">
                {stats.waiting.readyForPickup} ready for pickup · {stats.lowStock} low on stock
              </span>
            </Link>
          </div>

          <div className="card">
            <h2>Sales per day</h2>
            <p className="muted small chart-sub">Last 30 days, online and in the shop. Cancelled orders are not counted.</p>
            <SalesChart days={stats.daily} />
          </div>

          <div className="grid-2 dash-row">
            <div className="card">
              <h2>Top 5 books</h2>
              {stats.topBooks.length === 0 ? (
                <p className="muted">No sales yet.</p>
              ) : (
                <ol className="top-books">
                  {stats.topBooks.map((b, i) => (
                    <li key={b.bookId}>
                      <span className="rank">{i + 1}</span>
                      {b.coverUrl ? <img className="thumb" src={b.coverUrl} alt="" /> : <div className="thumb" />}
                      <Link to={`/admin/books/${b.bookId}/stock`} className="strong-link">
                        {b.title}
                      </Link>
                      <span className="right small">
                        {b.copies} sold
                        <br />
                        <span className="muted">{formatPrice(b.revenue)}</span>
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <LowStockCard />
          </div>
        </>
      )}

      <details className="card progress-card">
        <summary>
          <strong>Build progress</strong>{' '}
          <span className="muted small">
            {progress.filter((p) => p.done).length} of {progress.length} done
          </span>
        </summary>
        <ul className="checklist">
          {progress.map((p) => (
            <li key={p.text} className={p.done ? 'done' : ''}>
              {p.done ? '✅' : '⬜'} {p.text}
            </li>
          ))}
        </ul>
      </details>
    </>
  )
}
