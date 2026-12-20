/** Card helpers for the demo checkout form. The server checks everything again. */

export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'unknown'

export function detectBrand(digits: string): CardBrand {
  if (digits.startsWith('4')) return 'visa'
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(digits)) return 'mastercard'
  if (/^3[47]/.test(digits)) return 'amex'
  return 'unknown'
}

export const onlyDigits = (value: string) => value.replace(/\D/g, '')

/** "4242424242424242" → "4242 4242 4242 4242" (Amex: 4-6-5). */
export function formatCardNumber(value: string): string {
  const digits = onlyDigits(value)
  if (detectBrand(digits) === 'amex') {
    const d = digits.slice(0, 15)
    return [d.slice(0, 4), d.slice(4, 10), d.slice(10)].filter(Boolean).join(' ')
  }
  return (
    digits
      .slice(0, 19)
      .match(/.{1,4}/g)
      ?.join(' ') ?? ''
  )
}

/** "1230" → "12/30". Typing "4" becomes "04/". */
export function formatExpiry(value: string, previous: string): string {
  const digits = onlyDigits(value).slice(0, 4)
  // Let backspace remove the slash naturally
  if (value.length < previous.length) return value
  if (digits.length === 1 && Number(digits) > 1) return `0${digits}/`
  if (digits.length >= 2) return `${digits.slice(0, 2)}/${digits.slice(2)}`
  return digits
}

export function passesLuhn(digits: string): boolean {
  let sum = 0
  let double = false
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i])
    if (double) {
      d *= 2
      if (d > 9) d -= 9
    }
    sum += d
    double = !double
  }
  return digits.length >= 12 && sum % 10 === 0
}

/** null if fine, otherwise a short message. */
export function expiryError(expiry: string, now = new Date()): string | null {
  const m = /^(\d{2})\/(\d{2})$/.exec(expiry)
  if (!m) return 'Use MM/YY'
  const month = Number(m[1])
  if (month < 1 || month > 12) return 'Month must be 01–12'
  const endOfMonth = new Date(2000 + Number(m[2]), month, 1)
  return now >= endOfMonth ? 'This card has expired' : null
}

export const cvcLength = (brand: CardBrand) => (brand === 'amex' ? 4 : 3)

export interface CardValues {
  cardNumber: string
  expiry: string
  cvc: string
  nameOnCard: string
}

export const emptyCard: CardValues = { cardNumber: '', expiry: '', cvc: '', nameOnCard: '' }

/** Checks every field. Returns an object with a message per wrong field. */
export function validateCard(card: CardValues): Partial<Record<keyof CardValues, string>> {
  const digits = onlyDigits(card.cardNumber)
  const brand = detectBrand(digits)
  const errors: Partial<Record<keyof CardValues, string>> = {}
  if (!passesLuhn(digits)) errors.cardNumber = 'Card number is not valid'
  const exp = expiryError(card.expiry)
  if (exp) errors.expiry = exp
  if (card.cvc.length !== cvcLength(brand)) errors.cvc = `${cvcLength(brand)} digits`
  if (!card.nameOnCard.trim()) errors.nameOnCard = 'Name is required'
  return errors
}
