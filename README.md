# Bookstore

A full-stack online bookstore: a NestJS REST API with a MySQL database, and a React frontend.

> Work in progress. So far: admin login (JWT, bcrypt, role-based access) and an admin panel.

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
   npm run start:dev         # http://localhost:3000/api
   ```
   On its first start, the backend creates the tables and a demo admin.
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

You can also log in with the email `admin@bookstore.local`.

## API so far

| Method | Path               | Access | Description                        |
| ------ | ------------------ | ------ | ---------------------------------- |
| POST   | `/api/auth/login`  | Public | `{ login, password }` → JWT + user |
| GET    | `/api/auth/me`     | Logged in | The current user                |
| GET    | `/api/admin/users` | Admin  | List all users                     |

## Tests

```bash
cd backend
npm run test:e2e
```
