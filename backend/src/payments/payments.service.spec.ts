import { HttpException } from '@nestjs/common';
import {
  detectBrand,
  passesLuhn,
  PaymentsService,
} from './payments.service.js';

describe('PaymentsService', () => {
  const service = new PaymentsService();
  const now = new Date(2026, 11, 20); // 20 Dec 2026
  const card = (cardNumber: string, expiry = '12/30') => ({
    cardNumber,
    expiry,
    cvc: '123',
    nameOnCard: 'Test',
  });
  const statusOf = (fn: () => unknown) => {
    try {
      fn();
    } catch (e) {
      return (e as HttpException).getStatus();
    }
    return 200;
  };

  it('accepts the success test card and keeps only brand and last 4', () => {
    expect(service.charge(card('4242 4242 4242 4242'), 10, now)).toEqual({
      brand: 'VISA',
      last4: '4242',
    });
  });

  it('declines the decline test card with 402', () => {
    expect(
      statusOf(() => service.charge(card('4000000000000002'), 10, now)),
    ).toBe(402);
  });

  it('refuses other real-looking cards in demo mode (402)', () => {
    expect(
      statusOf(() => service.charge(card('5555555555554444'), 10, now)),
    ).toBe(402);
  });

  it('rejects a number that fails the Luhn check (400)', () => {
    expect(
      statusOf(() => service.charge(card('4242424242424241'), 10, now)),
    ).toBe(400);
  });

  it('accepts a card until the end of its expiry month', () => {
    expect(statusOf(() => service.charge(card(TEST, '12/26'), 10, now))).toBe(
      200,
    );
    expect(statusOf(() => service.charge(card(TEST, '11/26'), 10, now))).toBe(
      400,
    );
    expect(statusOf(() => service.charge(card(TEST, '13/30'), 10, now))).toBe(
      400,
    );
  });

  it('knows the Luhn rule and the card brands', () => {
    expect(passesLuhn('79927398713')).toBe(true);
    expect(passesLuhn('79927398710')).toBe(false);
    expect(detectBrand('5105105105105100')).toBe('MASTERCARD');
    expect(detectBrand('2221000000000009')).toBe('MASTERCARD');
    expect(detectBrand('378282246310005')).toBe('AMEX');
  });
});

const TEST = '4242424242424242';
