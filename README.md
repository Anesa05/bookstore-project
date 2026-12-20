# Bookstore

A full-stack online bookstore: a NestJS REST API with a MySQL database, and a React frontend.

> Work in progress. So far: a public shop front with customer sign-up and login; admin login (JWT, bcrypt, role-based access), an admin panel, database migrations, the authors, genres and books API, and stock history with low-stock alerts.

## Tech stack

- **Backend:** NestJS 12 (TypeScript), TypeORM, MySQL/MariaDB, JWT with Passport, bcrypt
- **Frontend:** React 19, Vite, React Router
- **Tests:** Vitest + Supertest (end-to-end API tests)

## Project layout

```
backend/    NestJS REST API (served under /api)
frontend/   React app (the Vite dev server sends /api to the backend)
```

## Setup

You need Node.js 22+ and a MySQL or MariaDB server (for example from XAMPP).

1. Create the database:
   ```sql
   CREATE DATABASE bookstore CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```
2. Backend:
   ```bash
   cd backend
   cp .env.example .env      # then set JWT_SECRET to a long random string
   npm install --legacy-peer-deps
   npm run seed              # optional: demo books, authors, genres and a demo customer
   npm run seed:orders       # optional: a month of sample sales and reviews
   npm run start:dev         # http://localhost:3000/api
   ```
   On start, the backend runs any new database migrations, then creates a demo admin if there is none.
3. Frontend:
   ```bash
   cd frontend
   npm install --legacy-peer-deps
   npm run dev               # http://localhost:5173
   ```

## Demo login

| Role  | Username | Password   |
| ----- | -------- | ---------- |
| Admin | `admin`  | `admin123` |
| Customer | `customer` | `customer123` |

You can also log in with the emails `admin@bookstore.local` and `customer@bookstore.local`. The demo customer is created by `npm run seed`.

`npm run seed` adds 31 real books (with covers from Open Library), 26 authors and 8 genres. Some books are below their low-stock level on purpose. It is safe to run again: it only adds what is missing and never changes existing rows.

`npm run seed:orders` adds a month of sample sales (online delivery, pickup and walk-in), in realistic statuses, from 4 sample readers (`lena@bookstore.local` and others, password `reader123`), plus some reviews. Every sale goes through the stock service, so the stock history stays correct. It runs only once.

## API so far

| Method | Path               | Access | Description                        |
| ------ | ------------------ | ------ | ---------------------------------- |
| POST   | `/api/auth/register` | Public | `{ name, email, password }` → creates a customer, returns JWT + user (409 if the email is taken) |
| POST   | `/api/auth/login`  | Public | `{ login, password }` → JWT + user |
| GET    | `/api/auth/me`     | Logged in | The current user                |
| GET    | `/api/admin/users` | Admin  | List all users                     |
| GET    | `/api/authors`, `/api/authors/:id` | Public | List authors, or get one |
| POST / PUT / DELETE | `/api/authors`, `/api/authors/:id` | Admin | Create, replace or delete an author |
| GET    | `/api/genres`, `/api/genres/:id` | Public | List genres, or get one |
| POST / PUT / DELETE | `/api/genres`, `/api/genres/:id` | Admin | Create, rename or delete a genre (409 if the name is taken) |
| GET    | `/api/books?search=&genre=&minPrice=&maxPrice=&sort=&page=&pageSize=` | Public | Search, filter, sort (`title`, `price_asc`, `price_desc`, `newest`) and page the catalog → `{ items, total, page, pageSize }` |
| GET    | `/api/books/:id` | Public | One book with its author and genre |
| POST / PUT / DELETE | `/api/books`, `/api/books/:id` | Admin | Create (with first stock), replace (stock is kept) or delete a book |
| POST   | `/api/admin/books/:id/stock` | Admin | Log a stock change `{ change, reason, note }` (reason `DELIVERY`, `CORRECTION` or `RETURN`). Stock never goes below 0 (409) |
| GET    | `/api/admin/books/:id/stock-movements` | Admin | A book's stock history: change, stock after, reason, note, who and when |
| GET    | `/api/admin/books/low-stock` | Admin | Books below their low-stock level |
| GET    | `/api/cart` | Logged in | My cart: `{ items, count, subtotal }` |
| POST   | `/api/cart` | Logged in | `{ bookId, quantity? }` add a book (merges with the same book; never more than the stock: 409) |
| PATCH  | `/api/cart/:itemId` | Logged in | `{ quantity }` change a quantity |
| DELETE | `/api/cart/:itemId` | Logged in | Remove an item |
| POST   | `/api/orders` | Logged in | Checkout: `{ fulfillment, shippingAddress?, payment }` (fulfillment `DELIVERY` or `PICKUP`) turns the cart into an order. 402 if the card is declined, 409 if a book sold out |
| GET    | `/api/orders`, `/api/orders/:id` | Logged in | My orders, or one of them |
| GET    | `/api/admin/orders?status=&channel=&search=&page=` | Admin | All orders, newest first. `search` is an order number or a customer name/email. Each order lists its `nextStatuses` |
| GET    | `/api/admin/orders/:id` | Admin | One order with the customer |
| PATCH  | `/api/admin/orders/:id` | Admin | `{ status }`. Delivery: pending → shipped → delivered. Pickup: pending → ready for pickup → picked up. Cancel while the books are still in the shop; this puts them back in stock |
| POST   | `/api/admin/sales` | Admin | A walk-in sale at the shop counter: `{ items: [{ bookId, quantity }], paymentMethod: CASH or CARD }`. Saved as a completed `IN_STORE` order |
| GET    | `/api/admin/dashboard` | Admin | Sales totals (all time, last 30 days), by channel, per day, top 5 books, orders waiting, low-stock count. Summed in SQL; cancelled orders excluded |
| GET    | `/api/books/:id/reviews` | Public | `{ average, count, breakdown, items }`. Each review says if the reviewer bought the book here (`verifiedPurchase`) |
| POST   | `/api/books/:id/reviews` | Customer | `{ rating: 1-5, comment? }`. One review per customer per book (409 for a second) |
| DELETE | `/api/books/:id/reviews/:reviewId` | Author or admin | Delete a review |

## Demo payment

There is no real payment provider and no API key. A small `PaymentsService` checks the card like a real one would (Luhn check digit, expiry date) and then:

| Card number | Result |
| --- | --- |
| `4242 4242 4242 4242` | Accepted (any future expiry, any 3-digit CVC, any name) |
| `4000 0000 0000 0002` | Declined (HTTP 402) |
| Any other valid card number | Refused with "Demo mode" (HTTP 402) |

Only the card brand and the last 4 digits are saved on the order. The full number and the CVC are never stored or logged.

## Database migrations

The schema is changed only by TypeORM migrations in `backend/src/database/migrations/` (`synchronize` is off). The app runs pending migrations when it starts. You can also run them by hand:

```bash
cd backend
npm run migration:run       # apply new migrations
npm run migration:revert    # undo the last one
npm run migration:show      # list them and whether each has run
```

After changing an entity, generate a migration from the difference, then add its class to `src/database/migrations/index.ts`:

```bash
npm run migration:generate -- src/database/migrations/AddBooks
```

XAMPP ships MariaDB, so `DB_TYPE` defaults to `mariadb`. Set `DB_TYPE=mysql` for a real MySQL server.

## Tests

The end-to-end tests start the real API against the real database (MySQL must be running). Each test creates its own data and removes it afterwards.

```bash
cd backend
npm test              # unit tests (payments, status flows, totals, validation)
npm run test:e2e      # end-to-end API tests
npm run test:e2e:cov  # the same, with a coverage report

cd ../frontend
npm test              # unit tests (card form helpers)
```

What the end-to-end tests cover: login and sign-up, the catalog and filters, books, authors and genres, the stock history, the cart, checkout with the demo payment, admin orders and their status flows, walk-in sales, reviews, the dashboard numbers, and error responses. They include race tests: two buyers for the last copy, two admins cancelling the same order, and two reviews or two books with the same ISBN sent at once.

Coverage of the backend from the end-to-end tests: about **97% of lines**.
