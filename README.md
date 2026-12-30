# Bookstore

[![CI](https://github.com/Anesa05/bookstore-project/actions/workflows/ci.yml/badge.svg)](https://github.com/Anesa05/bookstore-project/actions/workflows/ci.yml)

A full-stack bookstore that sells **online and in a real shop**: a NestJS REST API with a MySQL database, and a React frontend for customers and for the shop's staff.

Customers browse, buy and choose home delivery or in-store pickup. Staff manage the books, ring up walk-in sales at the counter, move orders through their status, and see every copy that came in or went out.

![The shop's catalog](docs/screenshots/shop-catalog.jpg)

## Features

**For customers**

- Sign up and log in (JWT, bcrypt-hashed passwords)
- Catalog with search by title or author, genre and price filters, sorting and pages
- Book page with cover, description, shelf location in the shop, and reviews
- Cart saved per user, with stock limits
- Checkout with **home delivery** or **in-store pickup**, and a demo card payment (no real provider; see [Demo payment](#demo-payment))
- Order history with a progress bar for each order
- Wishlist: save books for later with the ♡ on any book
- Star ratings and reviews, one per customer per book, with a "Bought here" badge for real buyers

**For staff (admin panel)**

- Dashboard: sales for the last 30 days, the online/shop split, a sales-per-day chart, top books, orders waiting and low-stock books
- Books, authors and genres: create, edit, delete
- **Stock history** for every book: deliveries, sales, corrections and returns, with who logged it, why, and the running total
- **Low-stock alerts** on the dashboard and the books list
- Orders: filter, search, and move along the flow (delivery: pending → shipped → delivered; pickup: pending → ready for pickup → picked up). Cancelling puts the books back in stock
- **Walk-in sales** at the shop counter (cash or card), saved as orders
- Users list

| | |
| --- | --- |
| ![Admin dashboard](docs/screenshots/admin-dashboard.jpg) | ![Orders list](docs/screenshots/admin-orders.jpg) |
| Dashboard | Orders, online and in the shop |
| ![New sale at the counter](docs/screenshots/admin-new-sale.jpg) | ![Stock history of a book](docs/screenshots/admin-stock-history.jpg) |
| Walk-in sale at the counter | Stock history of a book |
| ![Book page](docs/screenshots/shop-book.jpg) | ![Checkout](docs/screenshots/shop-checkout.jpg) |
| Book page with reviews | Checkout with the demo card |

## Design choices worth knowing

- **One place changes stock.** Every change (sale, delivery, cancel, correction) goes through `StockService.adjust()`: a conditional `UPDATE ... WHERE stock >= amount` plus a history row, in one transaction. Two buyers can't both get the last copy, and the history always adds up to the stock.
- **One cart makes one order.** Checkout locks the cart lines (`SELECT ... FOR UPDATE`) inside its transaction, so a double click or a second tab waits, then finds the cart empty. Adding to the cart is one atomic "insert or add" statement, so quick clicks are all counted.
- **Status flows are a table**, not scattered `if`s (`orders/order-status.ts`). The API tells the admin screen which next steps are allowed, so the buttons and the rules never disagree.
- **Orders keep a copy** of each book's title and price, so old orders don't change when a book is edited.
- **Money is added up in cents**, never with floating-point euros.
- **Migrations, not `synchronize`**: the schema changes only through reviewed TypeORM migrations.
- **Careful logins.** Login and sign-up are rate limited per IP address, a missing account takes as long to answer as a wrong password, and the user's role is read from the database on every request, so a removed account or role stops working at once.
- **One error format**: every validation error is one clear message per field, and database errors (duplicates, books still in orders) become 409/400 instead of 500.

## How it was built with AI

The project was built with an AI coding assistant (Claude Code), with me in charge of the decisions. The way of working:

1. **Decide first, then build.** We wrote the features, data model and API down before coding, and kept a step-by-step plan. Each decision (MySQL instead of PostgreSQL, euro prices, how cancels and walk-in sales work) was recorded so it never had to be repeated.
2. **One small step at a time.** Each step was built, tested, checked in the browser, and committed on its own, with a clear message.
3. **Tests as the safety net.** The AI wrote end-to-end tests against the real database for each feature, including race tests (two buyers for the last copy). They found real bugs, such as a database deadlock in checkout, which we then fixed.
4. **Review, don't just accept.** I read the code, asked why each choice was made, and kept a study guide so I can explain every part.

## Tech stack

- **Backend:** NestJS 12 (TypeScript), TypeORM, MySQL/MariaDB, JWT with Passport, bcrypt, class-validator, Helmet, OpenAPI (Swagger)
- **Frontend:** React 19, Vite, React Router
- **Tests:** Vitest + Supertest (end-to-end API tests against a real database), Vitest unit tests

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
   npm install
   npm run seed              # optional: demo books, authors, genres and a demo customer
   npm run seed:orders       # optional: a month of sample sales and reviews
   npm run start:dev         # http://localhost:3000/api
   ```
   On start, the backend runs any new database migrations, then creates a demo admin if there is none.
3. Frontend:
   ```bash
   cd frontend
   npm install
   npm run dev               # http://localhost:5173
   ```

## Demo login

| Role  | Username | Password   |
| ----- | -------- | ---------- |
| Admin | `admin`  | `admin123` |
| Customer | `customer` | `customer123` |

You can also log in with the emails `admin@bookstore.local` and `customer@bookstore.local`. The demo customer is created by `npm run seed`.

`npm run seed` adds 31 real books (cover photos are linked from Google Books and Open Library), 26 authors and 8 genres. Some books are below their low-stock level on purpose. It is safe to run again: it only adds what is missing and never changes existing rows.

`npm run seed:orders` adds a month of sample sales (online delivery, pickup and walk-in), in realistic statuses, from 4 sample readers (`lena@bookstore.local` and others, password `reader123`), plus some reviews. Every sale goes through the stock service, so the stock history stays correct. It runs only once.

## API

Interactive docs, generated from the code: start the backend and open http://localhost:3000/api/docs. You can log in and try every route there.

| Method | Path               | Access | Description                        |
| ------ | ------------------ | ------ | ---------------------------------- |
| POST   | `/api/auth/register` | Public | `{ name, email, password }` → creates a customer, returns JWT + user (409 if the email is taken) |
| POST   | `/api/auth/login`  | Public | `{ login, password }` → JWT + user |
| GET    | `/api/health`      | Public | `{ status: "ok" }` if the API can reach its database |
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
| GET    | `/api/wishlist` | Logged in | My saved books, newest first: `{ items, bookIds }` |
| PUT / DELETE | `/api/wishlist/:bookId` | Logged in | Save or unsave a book (204). Both are idempotent: doing it twice is fine |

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

Every push to `main` runs all the checks below in GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)): formatting, lint, builds, unit tests, and the end-to-end tests against an empty MariaDB that the migrations and the seed fill first.

The end-to-end tests start the real API against the real database (MySQL must be running). Each test creates its own data and removes it afterwards.

```bash
cd backend
npm test              # unit tests (payments, status flows, totals, validation)
npm run test:e2e      # end-to-end API tests
npm run test:e2e:cov  # the same, with a coverage report

cd ../frontend
npm test              # unit tests (card form helpers)
```

What the end-to-end tests cover: login and sign-up, the catalog and filters, books, authors and genres, the stock history, the cart, checkout with the demo payment, admin orders and their status flows, walk-in sales, reviews, the wishlist, the dashboard numbers, and error responses. They include race tests: two buyers for the last copy, two admins cancelling the same order, and two reviews or two books with the same ISBN sent at once, three saves of the same book to a wishlist at once, the same cart checked out four times at once, and eight quick clicks on "Add to cart".

Coverage of the backend from the end-to-end tests: about **97% of lines**.
