import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { api, formatDate, formatPrice, type Order, type OrderStatus } from '../api'
import { OrderStatusPill } from '../store/OrderStatusPill'
import { usePageTitle } from '../PageTitle'

const actionLabel: Partial<Record<OrderStatus, string>> = {
  SHIPPED: 'Mark as shipped',
  DELIVERED: 'Mark as delivered',
  READY_FOR_PICKUP: 'Ready for pickup',
  PICKED_UP: 'Mark as picked up',
  CANCELLED: 'Cancel order',
}

export function AdminOrderPage() {
  const { id } = useParams()
  const [params] = useSearchParams()
  const justSold = params.get('sold') === '1'
  const [order, setOrder] = useState<Order | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => {
    api<Order>(`/admin/orders/${id}`)
      .then(setOrder)
      .catch((e: Error) => setError(e.message))
  }, [id])

  async function move(status: OrderStatus) {
    if (status === 'CANCELLED' && !confirm(`Cancel order #${id}? The books go back into stock.`)) return
    setBusy(true)
    setError(null)
    setMessage(null)
    try {
      const updated = await api<Order>(`/admin/orders/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) })
      setOrder(updated)
      setMessage(status === 'CANCELLED' ? 'Order cancelled. The books are back in stock.' : 'Status updated.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update')
    } finally {
      setBusy(false)
    }
  }

  usePageTitle(order ? `Order #${order.id} · Admin` : 'Order · Admin')

  if (!order) {
    return error ? (
      <>
        <p className="error">{error}</p>
        <Link to="/admin/orders">← All orders</Link>
      </>
    ) : (
      <p className="muted">Loading…</p>
    )
  }

  const next = order.nextStatuses ?? []
  const forward = next.filter((s) => s !== 'CANCELLED')

  return (
    <>
      <Link to="/admin/orders" className="small">
        ← All orders
      </Link>
      <div className="page-head">
        <h1>Order #{order.id}</h1>
        <OrderStatusPill status={order.status} />
      </div>

      <div className="card order-actions">
        <div>
          <strong>
            {order.channel === 'IN_STORE'
              ? '🏬 Walk-in sale in the shop'
              : order.fulfillment === 'DELIVERY'
                ? '🚚 Home delivery'
                : '🏬 Pickup in store'}
          </strong>
          <div className="muted small">Placed {formatDate(order.createdAt)}</div>
        </div>
        <div className="actions">
          {forward.map((s) => (
            <button key={s} disabled={busy} onClick={() => move(s)}>
              {actionLabel[s]}
            </button>
          ))}
          {next.includes('CANCELLED') && (
            <button className="danger" disabled={busy} onClick={() => move('CANCELLED')}>
              Cancel order
            </button>
          )}
          {next.length === 0 && <span className="muted small">No further steps.</span>}
        </div>
      </div>
      {justSold && (
        <p className="success" role="status">
          Sale complete. Stock is updated. <Link to="/admin/sales/new">Start a new sale →</Link>
        </p>
      )}
      {message && <p className="success">{message}</p>}
      {error && <p className="error">{error}</p>}

      <div className="grid-2 order-details">
        <div className="card">
          <h2>Books</h2>
          <table>
            <thead>
              <tr>
                <th>Book</th>
                <th className="right">Qty</th>
                <th className="right">Price</th>
                <th className="right">Total</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((i) => (
                <tr key={i.id}>
                  <td>
                    <Link to={`/admin/books/${i.bookId}/stock`} className="strong-link">
                      {i.title}
                    </Link>
                  </td>
                  <td className="right">{i.quantity}</td>
                  <td className="right nowrap">{formatPrice(i.unitPrice)}</td>
                  <td className="right nowrap">{formatPrice(i.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <td colSpan={3} className="right">
                  <strong>Total</strong>
                </td>
                <td className="right nowrap">
                  <strong>{formatPrice(order.total)}</strong>
                </td>
              </tr>
            </tfoot>
          </table>
          {order.paymentBrand && (
            <p className="muted small">
              {order.paymentLast4
                ? `Paid online with ${order.paymentBrand} •••• ${order.paymentLast4}`
                : `Paid in the shop by ${order.paymentBrand === 'CASH' ? 'cash' : 'card'}`}
            </p>
          )}
        </div>
        <div className="card">
          <h2>Customer</h2>
          {order.customer ? (
            <p>
              {order.customer.name}
              <br />
              <a href={`mailto:${order.customer.email}`}>{order.customer.email}</a>
            </p>
          ) : (
            <p className="muted">Walk-in customer</p>
          )}
          {order.shippingAddress && (
            <>
              <h3>Ship to</h3>
              <address>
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
            </>
          )}
        </div>
      </div>
    </>
  )
}
