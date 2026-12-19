import { CreateUsers1766140000000 } from './1766140000000-CreateUsers.js';
import { CreateAuthorsAndGenres1797721301265 } from './1797721301265-CreateAuthorsAndGenres.js';
import { CreateBooks1797721592115 } from './1797721592115-CreateBooks.js';
import { CreateStockMovements1797722059956 } from './1797722059956-CreateStockMovements.js';

/**
 * Every migration, oldest first. After `npm run migration:generate`,
 * add the new class to this list.
 */
export const migrations = [
  CreateUsers1766140000000,
  CreateAuthorsAndGenres1797721301265,
  CreateBooks1797721592115,
  CreateStockMovements1797722059956,
];
