import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { api, formatPrice, type Fulfillment, type Order, type ShippingAddress } from '../api'
import { useAuth } from '../auth/useAuth'
import { emptyCard, validateCard, type CardValues } from './card'
import { CardForm } from './CardForm'
import { useCart } from './cartContext'
import { usePageTitle } from '../PageTitle'

/** A short pause, so paying feels like talking to a bank. */
const pause = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

const emptyAddress: ShippingAddress = {
  fullName: '',
  street: '',
  city: '',
  postalCode: '',
  country: '',
  phone: '',
}

function validateAddress(a: ShippingAddress): Partial<Record<keyof ShippingAddress, string>> {
  const errors: Partial<Record<keyof ShippingAddress, string>> = {}
  if (!a.fullName.trim()) errors.fullName = 'Required'
  if (!a.street.trim()) errors.street = 'Required'
  if (!a.city.trim()) errors.city = 'Required'
  if (a.postalCode.trim().length < 2) errors.postalCode = 'Required'
  if (a.country.trim().length < 2) errors.country = 'Required'
  return errors
}

export function CheckoutPage() {
  const { user, loading } = useAuth()
  const { cart, refresh } = useCart()
  const navigate = useNavigate()
  const [fulfillment, setFulfillment] = useState<Fulfillment>('DELIVERY')
  const [address, setAddress] = useState<ShippingAddress>(emptyAddress)
  const [card, setCard] = useState<CardValues>(emptyCard)
  const [showErrors, setShowErrors] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  usePageTitle('Checkout')

  if (loading) return <p className="muted">Loading…</p>
  if (!user) return <Navigate to="/login?next=/checkout" replace />
  if (!cart) return <p className="muted">Loading your cart…</p>
  if (cart.items.length === 0 && !submitting) return <Navigate to="/cart" replace />

  const addressErrors = fulfillment === 'DELIVERY' ? validateAddress(address) : {}
  const cardErrors = validateCard(card)
  const blocked = cart.items.some((i) => i.notEnoughStock)

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setShowErrors(true)
    setError(null)
    if (Object.keys(addressErrors).length || Object.keys(cardErrors).length) return
    setSubmitting(true)
    try {
      const { phone, ...rest } = address
      const [order] = await Promise.all([
        api<Order>('/orders', {
          method: 'POST',
          body: JSON.stringify({
            fulfillment,
            shippingAddress: fulfillment === 'DELIVERY' ? { ...rest, ...(phone?.trim() ? { phone } : {}) } : undefined,
            // Sent once to the server, never saved in the browser
            payment: card,
          }),
        }),
        pause(900),
      ])
      await refresh() // the cart is empty now
      navigate(`/orders/${order.id}?placed=1`, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payment failed')
      setSubmitting(false)
      void refresh() // stock may have changed
    }
  }

  const field = (
    key: keyof ShippingAddress,
    label: string,
    extra: { className?: string; autoComplete?: string } = {},
  ) => (
    <label className={extra.className}>
      {label}
      <input
        value={address[key] ?? ''}
        autoComplete={extra.autoComplete}
        onChange={(e) => setAddress({ ...address, [key]: e.target.value })}
        aria-invalid={showErrors && !!addressErrors[key]}
      />
      {showErrors && addressErrors[key] && <span className="field-error">{addressErrors[key]}</span>}
    </label>
  )

  return (
    <>
      <div className="demo-banner" role="note">
        <strong>Demo mode:</strong> no real payment is taken. Use the test card <code>4242 4242 4242 4242</code>, any
        future date and any CVC. <code>4000 0000 0000 0002</code> is declined.
      </div>
      <h1>Checkout</h1>
      <form className="cart-layout" onSubmit={onSubmit} noValidate>
        <div className="checkout-steps">
          <section className="card">
            <h2>1. How do you want your books?</h2>
            <div className="choice-row">
              <label className={`choice ${fulfillment === 'DELIVERY' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  checked={fulfillment === 'DELIVERY'}
                  onChange={() => setFulfillment('DELIVERY')}
                />
                <span>
                  <strong>🚚 Home delivery</strong>
                  <small className="muted">We post it to your address</small>
                </span>
              </label>
              <label className={`choice ${fulfillment === 'PICKUP' ? 'selected' : ''}`}>
                <input
                  type="radio"
                  name="fulfillment"
                  checked={fulfillment === 'PICKUP'}
                  onChange={() => setFulfillment('PICKUP')}
                />
                <span>
                  <strong>🏬 Pick up in store</strong>
                  <small className="muted">We tell you when it is ready</small>
                </span>
              </label>
            </div>
            {fulfillment === 'DELIVERY' ? (
              <div className="form grid-2 address">
                {field('fullName', 'Full name', {
                  className: 'span-2',
                  autoComplete: 'name',
                })}
                {field('street', 'Street and number', {
                  className: 'span-2',
                  autoComplete: 'street-address',
                })}
                {field('city', 'City', { autoComplete: 'address-level2' })}
                {field('postalCode', 'Postal code', {
                  autoComplete: 'postal-code',
                })}
                {field('country', 'Country', { autoComplete: 'country-name' })}
                <label>
                  <span>
                    Phone <span className="muted">(optional)</span>
                  </span>
                  <input
                    value={address.phone ?? ''}
                    autoComplete="tel"
                    onChange={(e) => setAddress({ ...address, phone: e.target.value })}
                  />
                </label>
              </div>
            ) : (
              <p className="muted">Pick it up at the shop desk. Bring your order number.</p>
            )}
          </section>

          <section className="card">
            <h2>2. Payment</h2>
            <CardForm value={card} onChange={setCard} errors={cardErrors} showErrors={showErrors} />
            <div className="test-cards">
              <strong>Test cards</strong>
              <button
                type="button"
                className="link-btn"
                onClick={() => setCard({ ...card, cardNumber: '4242 4242 4242 4242' })}
              >
                4242 4242 4242 4242
              </button>{' '}
              is accepted ·{' '}
              <button
                type="button"
                className="link-btn"
                onClick={() => setCard({ ...card, cardNumber: '4000 0000 0000 0002' })}
              >
                4000 0000 0000 0002
              </button>{' '}
              is declined. Any future date, any CVC.
            </div>
          </section>
        </div>

        <aside className="card summary">
          <h2>Your order</h2>
          <ul className="summary-lines">
            {cart.items.map((line) => (
              <li key={line.id}>
                <span>
                  {line.quantity} × {line.book.title}
                </span>
                <span>{formatPrice(line.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <div className="summary-row">
            <span>{fulfillment === 'DELIVERY' ? 'Delivery' : 'Pickup'}</span>
            <span className="success">Free</span>
          </div>
          <div className="summary-row total">
            <span>Total</span>
            <strong>{formatPrice(cart.subtotal)}</strong>
          </div>
          {blocked && <p className="error small">Some books have fewer copies left. Go back to your cart.</p>}
          {error && (
            <p className="error" role="alert">
              {error}
            </p>
          )}
          <button type="submit" disabled={submitting || blocked}>
            {submitting ? 'Paying…' : `Pay ${formatPrice(cart.subtotal)}`}
          </button>
          <Link to="/cart" className="small center-text">
            ← Back to cart
          </Link>
        </aside>
      </form>
    </>
  )
}
