import { BadRequestException, HttpException, Injectable } from '@nestjs/common';

export type CardBrand = 'VISA' | 'MASTERCARD' | 'AMEX' | 'CARD';

export interface CardDetails {
  cardNumber: string;
  /** "MM/YY" */
  expiry: string;
  cvc: string;
  nameOnCard: string;
}

export interface PaymentResult {
  brand: CardBrand;
  last4: string;
}

/** Test cards for the demo, like a payment provider's test mode. */
export const TEST_CARDS = {
  SUCCESS: '4242424242424242',
  DECLINED: '4000000000000002',
};

/**
 * A simulated card payment. No real provider, no API keys, no money moves.
 * It checks the card like a real one would (Luhn check digit, expiry date),
 * then accepts or declines the documented test cards.
 *
 * The full card number and the CVC are never stored or logged: only the
 * brand and the last 4 digits leave this class.
 */
@Injectable()
export class PaymentsService {
  charge(card: CardDetails, amount: number, now = new Date()): PaymentResult {
    const number = card.cardNumber.replace(/[\s-]/g, '');
    if (!/^\d{12,19}$/.test(number) || !passesLuhn(number)) {
      throw new BadRequestException('Card number is not valid');
    }
    if (isExpired(card.expiry, now)) {
      throw new BadRequestException('Card has expired');
    }
    if (amount <= 0) {
      throw new BadRequestException('Nothing to pay');
    }

    if (number === TEST_CARDS.DECLINED) {
      // 402 Payment Required: the card is fine, but the bank said no
      throw new HttpException('Card declined', 402);
    }
    if (number !== TEST_CARDS.SUCCESS) {
      throw new HttpException(
        'Demo mode: use the test card 4242 4242 4242 4242',
        402,
      );
    }
    return { brand: detectBrand(number), last4: number.slice(-4) };
  }
}

/** The Luhn check digit that every real card number passes. */
export function passesLuhn(number: string): boolean {
  let sum = 0;
  let double = false;
  for (let i = number.length - 1; i >= 0; i--) {
    let digit = Number(number[i]);
    if (double) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    double = !double;
  }
  return sum % 10 === 0;
}

export function detectBrand(number: string): CardBrand {
  if (number.startsWith('4')) return 'VISA';
  if (/^(5[1-5]|2(2[2-9]|[3-6]\d|7[01]|720))/.test(number)) return 'MASTERCARD';
  if (/^3[47]/.test(number)) return 'AMEX';
  return 'CARD';
}

/** A card is valid until the end of its expiry month. */
function isExpired(expiry: string, now: Date): boolean {
  const match = /^(\d{2})\/(\d{2})$/.exec(expiry);
  if (!match) return true;
  const month = Number(match[1]);
  const year = 2000 + Number(match[2]);
  if (month < 1 || month > 12) return true;
  const firstDayAfter = new Date(year, month, 1); // month is 1-based here
  return now >= firstDayAfter;
}
