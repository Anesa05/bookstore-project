import { useEffect, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { api, formatDate, formatPrice, type Order } from '../api'
import { useAuth } from '../auth/useAuth'
import { OrderStatusPill } from './OrderStatusPill'
import { usePageTitle } from '../PageTitle'

export function MyOrdersPage() {
  const { user, loading } = useAuth()
  const [orders, setOrders] = useState<Order[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    api<Order[]>('/orders')
      .then(setOrders)
      .catch((err: Error) => setError(err.message))
  }, [user])

  usePageTitle('My orders')

  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <Navigate to="/login?next=/orders" replace />
  if (error) return <p className="error">{error}</p>
  if (!orders) return <p className="muted">Loading your orders…</p>
  if (orders.length === 0) {
    return (
      <div className="card empty">
        <h1>No orders yet</h1>
        <p className="muted">When you buy something, it shows up here.</p>
        <Link className="button" to="/">
          Browse books
        </Link>
      </div>
    )
  }

  return (
    <>
      <h1>My orders</h1>
      <div className="order-list">
        {orders.map((o) => {
          const count = o.items.reduce((n, i) => n + i.quantity, 0)
          return (
            <Link key={o.id} to={`/orders/${o.id}`} className="card order-row">
              <div>
                <strong>Order #{o.id}</strong>
                <div className="muted small">{formatDate(o.createdAt)}</div>
              </div>
              <div className="small">
                {count} book{count === 1 ? '' : 's'} · {o.fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}
              </div>
              <OrderStatusPill status={o.status} />
              <strong>{formatPrice(o.total)}</strong>
            </Link>
          )
        })}
      </div>
    </>
  )
}
