import { useEffect, useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import { api, formatDate, formatPrice, type Order, type OrderStatus } from '../api'
import { useAuth } from '../auth/useAuth'
import { BookCover } from './BookCard'
import { OrderStatusPill } from './OrderStatusPill'
import { usePageTitle } from '../PageTitle'

const DELIVERY_STEPS: OrderStatus[] = ['PENDING', 'SHIPPED', 'DELIVERED']
const PICKUP_STEPS: OrderStatus[] = ['PENDING', 'READY_FOR_PICKUP', 'PICKED_UP']
const stepLabel: Partial<Record<OrderStatus, string>> = {
  PENDING: 'Order placed',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  READY_FOR_PICKUP: 'Ready for pickup',
  PICKED_UP: 'Picked up',
}

export function OrderPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const justPlaced = params.get('placed') === '1'
  const { user, loading } = useAuth()
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!user) return
    api<Order>(`/orders/${id}`)
      .then(setOrder)
      .catch((err: Error) => setError(err.message))
  }, [id, user])

  usePageTitle(order ? `Order #${order.id}` : 'Order')

  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <Navigate to={`/login?next=/orders/${id}`} replace />
  if (error) {
    return (
      <div className="card empty">
        <h1>{error}</h1>
        <Link to="/orders">← My orders</Link>
      </div>
    )
  }
  if (!order) return <p className="muted">Loading the order…</p>

  const steps = order.fulfillment === 'DELIVERY' ? DELIVERY_STEPS : PICKUP_STEPS
  const reached = steps.indexOf(order.status)

  return (
    <>
      {justPlaced && (
        <div className="card placed" role="status">
          <h1>Thank you! 🎉</h1>
          <p>
            Your order <strong>#{order.id}</strong> is placed.{' '}
            {order.fulfillment === 'PICKUP'
              ? 'We will tell you when it is ready to pick up in the shop.'
              : 'We will post it to you soon.'}
          </p>
        </div>
      )}
      <div className="page-head">
        <h1>Order #{order.id}</h1>
        <OrderStatusPill status={order.status} />
      </div>
      <p className="muted">Placed {formatDate(order.createdAt)}</p>

      {order.status === 'CANCELLED' ? (
        <p className="error">This order was cancelled.</p>
      ) : (
        <ol className="progress">
          {steps.map((s, i) => (
            <li key={s} className={i <= reached ? 'done' : ''}>
              <span className="dot">{i <= reached ? '✓' : i + 1}</span>
              {stepLabel[s]}
            </li>
          ))}
        </ol>
      )}

      <div className="cart-layout">
        <div className="card cart-lines">
          {order.items.map((item) => (
            <div key={item.id} className="cart-row order-item">
              <Link to={`/books/${item.bookId}`} className="cart-cover">
                <BookCover book={{ title: item.title, coverUrl: item.coverUrl }} />
              </Link>
              <div className="cart-info">
                <Link to={`/books/${item.bookId}`} className="strong-link">
                  {item.title}
                </Link>
                <div className="small muted">
                  {item.quantity} × {formatPrice(item.unitPrice)}
                </div>
              </div>
              <strong>{formatPrice(item.lineTotal)}</strong>
            </div>
          ))}
        </div>
        <aside className="card summary">
          <h2>Summary</h2>
          <div className="summary-row total">
            <span>Total paid</span>
            <strong>{formatPrice(order.total)}</strong>
          </div>
          {order.paymentLast4 && (
            <p className="small">
              Paid with {order.paymentBrand} •••• {order.paymentLast4}
            </p>
          )}
          <div>
            <h3>{order.fulfillment === 'DELIVERY' ? 'Delivery address' : 'Pickup'}</h3>
            {order.shippingAddress ? (
              <address className="small">
                {order.shippingAddress.fullName}
                <br />
                {order.shippingAddress.street}
                <br />
                {order.shippingAddress.postalCode} {order.shippingAddress.city}
                <br />
                {order.shippingAddress.country}
                {order.shippingAddress.phone && (
                  <>
                    <br />
                    {order.shippingAddress.phone}
                  </>
                )}
              </address>
            ) : (
              <p className="small">At the shop desk. Bring your order number.</p>
            )}
          </div>
          <Link to="/orders" className="small center-text">
            ← All my orders
          </Link>
        </aside>
      </div>
    </>
  )
}
