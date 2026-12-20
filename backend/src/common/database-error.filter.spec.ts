import { databaseErrorFor } from './database-error.filter.js';

describe('DatabaseErrorFilter', () => {
  it('turns known database errors into clear client errors', () => {
    expect(databaseErrorFor('ER_DUP_ENTRY')?.getStatus()).toBe(409);
    expect(databaseErrorFor('ER_ROW_IS_REFERENCED_2')?.getStatus()).toBe(409);
    expect(databaseErrorFor('ER_NO_REFERENCED_ROW_2')?.getStatus()).toBe(400);
  });

  it('leaves unknown errors alone (they stay a 500)', () => {
    expect(databaseErrorFor('ER_SOMETHING_ELSE')).toBeUndefined();
  });
});
