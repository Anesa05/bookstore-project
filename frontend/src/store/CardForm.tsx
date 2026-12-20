import { cvcLength, detectBrand, formatCardNumber, formatExpiry, onlyDigits, type CardBrand, type CardValues } from './card'

const brandLabel: Record<CardBrand, string> = { visa: 'VISA', mastercard: 'Mastercard', amex: 'AMEX', unknown: '' }

export function BrandLogo({ brand }: { brand: CardBrand }) {
  if (brand === 'unknown') return null
  if (brand === 'mastercard') {
    return (
      <span className="brand-logo mastercard" aria-label="Mastercard">
        <i />
        <i />
      </span>
    )
  }
  return (
    <span className={`brand-logo ${brand}`} aria-label={brandLabel[brand]}>
      {brandLabel[brand]}
    </span>
  )
}

/** A card form that looks and behaves like a real one, with a live preview. */
export function CardForm({
  value,
  onChange,
  errors,
  showErrors,
}: {
  value: CardValues
  onChange: (v: CardValues) => void
  errors: Partial<Record<keyof CardValues, string>>
  showErrors: boolean
}) {
  const digits = onlyDigits(value.cardNumber)
  const brand = detectBrand(digits)
  const err = (field: keyof CardValues) => (showErrors ? errors[field] : undefined)

  // The digits typed so far, with dots for the rest
  const masked = formatCardNumber(digits.padEnd(brand === 'amex' ? 15 : 16, '0'))
    .split('')
    .map((ch, i, all) => (ch === ' ' ? ' ' : all.slice(0, i).join('').replace(/ /g, '').length < digits.length ? ch : '•'))
    .join('')

  return (
    <div className="card-form">
      <div className={`card-preview ${brand}`} aria-hidden="true">
        <div className="card-preview-top">
          <span className="chip" />
          <BrandLogo brand={brand} />
        </div>
        <div className="card-preview-number">{masked}</div>
        <div className="card-preview-bottom">
          <div>
            <small>Card holder</small>
            <span>{value.nameOnCard.trim() || 'YOUR NAME'}</span>
          </div>
          <div>
            <small>Expires</small>
            <span>{value.expiry || 'MM/YY'}</span>
          </div>
        </div>
      </div>

      <div className="form card-fields">
        <label>
          Card number
          <div className="input-with-logo">
            <input
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 5678 9012 3456"
              value={value.cardNumber}
              onChange={(e) => onChange({ ...value, cardNumber: formatCardNumber(e.target.value) })}
              aria-invalid={!!err('cardNumber')}
            />
            <BrandLogo brand={brand} />
          </div>
          {err('cardNumber') && <span className="field-error">{err('cardNumber')}</span>}
        </label>
        <div className="grid-2">
          <label>
            Expiry (MM/YY)
            <input
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM/YY"
              value={value.expiry}
              onChange={(e) => onChange({ ...value, expiry: formatExpiry(e.target.value, value.expiry) })}
              maxLength={5}
              aria-invalid={!!err('expiry')}
            />
            {err('expiry') && <span className="field-error">{err('expiry')}</span>}
          </label>
          <label>
            CVC
            <input
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder={brand === 'amex' ? '1234' : '123'}
              value={value.cvc}
              onChange={(e) => onChange({ ...value, cvc: onlyDigits(e.target.value).slice(0, cvcLength(brand)) })}
              aria-invalid={!!err('cvc')}
            />
            {err('cvc') && <span className="field-error">{err('cvc')}</span>}
          </label>
        </div>
        <label>
          Name on card
          <input
            autoComplete="cc-name"
            value={value.nameOnCard}
            onChange={(e) => onChange({ ...value, nameOnCard: e.target.value })}
            maxLength={100}
            aria-invalid={!!err('nameOnCard')}
          />
          {err('nameOnCard') && <span className="field-error">{err('nameOnCard')}</span>}
        </label>
      </div>
    </div>
  )
}
