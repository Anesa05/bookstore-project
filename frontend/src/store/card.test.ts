import { describe, expect, it } from 'vitest'
import { detectBrand, expiryError, formatCardNumber, formatExpiry, passesLuhn, validateCard } from './card'

describe('card helpers', () => {
  it('detects the brand from the first digits', () => {
    expect(detectBrand('4242')).toBe('visa')
    expect(detectBrand('5555')).toBe('mastercard')
    expect(detectBrand('2221')).toBe('mastercard')
    expect(detectBrand('3782')).toBe('amex')
    expect(detectBrand('6011')).toBe('unknown')
  })

  it('groups the number as you type (Amex 4-6-5)', () => {
    expect(formatCardNumber('4242424242424242')).toBe('4242 4242 4242 4242')
    expect(formatCardNumber('4242 42ab')).toBe('4242 42')
    expect(formatCardNumber('378282246310005')).toBe('3782 822463 10005')
    expect(formatCardNumber('')).toBe('')
  })

  it('formats the expiry as MM/YY', () => {
    expect(formatExpiry('4', '')).toBe('04/')
    expect(formatExpiry('12', '1')).toBe('12/')
    expect(formatExpiry('1230', '12/3')).toBe('12/30')
    // Deleting keeps what the user left
    expect(formatExpiry('12', '12/')).toBe('12')
  })

  it('knows the Luhn check', () => {
    expect(passesLuhn('4242424242424242')).toBe(true)
    expect(passesLuhn('4242424242424241')).toBe(false)
    expect(passesLuhn('0')).toBe(false) // too short
  })

  it('accepts a card until the end of its expiry month', () => {
    const now = new Date(2026, 11, 20)
    expect(expiryError('12/26', now)).toBeNull()
    expect(expiryError('11/26', now)).toBe('This card has expired')
    expect(expiryError('13/30', now)).toBe('Month must be 01–12')
    expect(expiryError('1/30', now)).toBe('Use MM/YY')
  })

  it('validates the whole form, with a 4-digit CVC for Amex', () => {
    const good = { cardNumber: '4242 4242 4242 4242', expiry: '12/30', cvc: '123', nameOnCard: 'Ana' }
    expect(validateCard(good)).toEqual({})
    expect(validateCard({ ...good, cardNumber: '3782 822463 10005', cvc: '123' })).toEqual({ cvc: '4 digits' })
    expect(validateCard({ ...good, nameOnCard: '  ' })).toEqual({ nameOnCard: 'Name is required' })
  })
})
