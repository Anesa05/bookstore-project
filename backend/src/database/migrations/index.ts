import { CreateUsers1766140000000 } from './1766140000000-CreateUsers.js';
import { CreateAuthorsAndGenres1797721301265 } from './1797721301265-CreateAuthorsAndGenres.js';
import { CreateBooks1797721592115 } from './1797721592115-CreateBooks.js';
import { CreateCartItems1797725725128 } from './1797725725128-CreateCartItems.js';
import { CreateOrders1797726125179 } from './1797726125179-CreateOrders.js';
import { CreateReviews1797727456841 } from './1797727456841-CreateReviews.js';
import { CreateStockMovements1797722059956 } from './1797722059956-CreateStockMovements.js';
import { CreateWishlistItems1797736501091 } from './1797736501091-CreateWishlistItems.js';

/**
 * Every migration, oldest first. After `npm run migration:generate`,
 * add the new class to this list.
 */
export const migrations = [
  CreateUsers1766140000000,
  CreateAuthorsAndGenres1797721301265,
  CreateBooks1797721592115,
  CreateStockMovements1797722059956,
  CreateCartItems1797725725128,
  CreateOrders1797726125179,
  CreateReviews1797727456841,
  CreateWishlistItems1797736501091,
];
