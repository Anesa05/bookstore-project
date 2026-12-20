import { BadRequestException, ValidationError } from '@nestjs/common';

/** Which rule to report first when a field breaks several. */
const PRIORITY = [
  'isDefined',
  'isNotEmpty',
  'isString',
  'isInt',
  'isNumber',
  'isBoolean',
  'isObject',
  'isArray',
  'isEnum',
  'isIn',
  'isEmail',
  'isIsbn',
  'isUrl',
  'matches',
  'arrayMinSize',
  'minLength',
  'min',
  'max',
  'maxLength',
  'arrayMaxSize',
];
const rank = (key: string) => {
  const i = PRIORITY.indexOf(key);
  return i === -1 ? PRIORITY.indexOf('matches') : i;
};

/** "shippingAddress", "authorId" → "Shipping address", "Author" */
const humanize = (property: string) => {
  const words = property
    .replace(/Id$/, '')
    .replace(/([a-z])([A-Z])/g, '$1 $2')
    .toLowerCase();
  return words.charAt(0).toUpperCase() + words.slice(1);
};

const isMissing = (value: unknown) =>
  value === undefined ||
  value === null ||
  (typeof value === 'string' && value.trim() === '');

/**
 * Turns class-validator's errors into one clear message per field:
 * - a missing value says "<Field> is required" (or the field's own message)
 * - otherwise the most basic broken rule wins (type before length)
 * Nested objects and arrays are walked, so "payment.cvc" reads "CVC must…".
 */
export function messagesFor(errors: ValidationError[]): string[] {
  const out: string[] = [];
  for (const error of errors) {
    if (error.constraints) {
      const entries = Object.entries(error.constraints).sort(
        ([a], [b]) => rank(a) - rank(b),
      );
      // A message we wrote ourselves doesn't start with the property name
      const custom = entries.find(([, m]) => !m.startsWith(error.property));
      if (isMissing(error.value)) {
        out.push(
          custom ? custom[1] : `${humanize(error.property)} is required`,
        );
      } else {
        out.push(entries[0][1]);
      }
    }
    if (error.children?.length) out.push(...messagesFor(error.children));
  }
  return [...new Set(out)];
}

export const validationExceptionFactory = (errors: ValidationError[]) =>
  new BadRequestException(messagesFor(errors));
