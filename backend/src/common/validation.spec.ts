import { Type } from 'class-transformer';
import { plainToInstance } from 'class-transformer';
import {
  IsInt,
  IsString,
  MaxLength,
  MinLength,
  ValidateNested,
  validateSync,
} from 'class-validator';
import { messagesFor } from './validation.js';

class Card {
  @IsString()
  @MinLength(3, { message: 'CVC must be 3 or 4 digits' })
  cvc: string;
}

class Body {
  @IsString()
  @MinLength(1)
  @MaxLength(10)
  name: string;

  @IsInt()
  authorId: number;

  @ValidateNested()
  @Type(() => Card)
  payment: Card;
}

const check = (plain: object) =>
  messagesFor(validateSync(plainToInstance(Body, plain)));

describe('messagesFor', () => {
  it('says a missing field is required, using our own message if there is one', () => {
    expect(check({ payment: {} })).toEqual([
      'Name is required',
      'Author is required',
      'CVC must be 3 or 4 digits',
    ]);
  });

  it('reports the type problem before the length problem', () => {
    expect(check({ name: 123, authorId: 1, payment: { cvc: '123' } })).toEqual([
      'name must be a string',
    ]);
  });

  it('reports a too-long value', () => {
    expect(
      check({ name: 'x'.repeat(11), authorId: 1, payment: { cvc: '123' } }),
    ).toEqual(['name must be shorter than or equal to 10 characters']);
  });

  it('treats empty text as missing', () => {
    expect(check({ name: '', authorId: 1, payment: { cvc: '123' } })).toEqual([
      'Name is required',
    ]);
  });
});
