import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { ErrorBoundary } from './ErrorBoundary'
import { KeyedById } from './KeyedById'
import { NotFoundPage } from './NotFoundPage'
import { AuthProvider } from './auth/AuthContext'
import { RequireAdmin } from './auth/RequireAdmin'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { BookPage } from './store/BookPage'
import { CartPage } from './store/CartPage'
import { CheckoutPage } from './store/CheckoutPage'
import { MyOrdersPage } from './store/MyOrdersPage'
import { OrderPage } from './store/OrderPage'
import { CartProvider } from './store/CartProvider'
import { WishlistProvider } from './store/WishlistProvider'
import { WishlistPage } from './store/WishlistPage'
import { CatalogPage } from './store/CatalogPage'
import { StoreLayout } from './store/StoreLayout'

// Staff pages are a separate download, fetched the first time one is opened
const admin = () => import('./pages/admin')
const AdminLayout = lazy(() => admin().then((m) => ({ default: m.AdminLayout })))
const AdminOrderPage = lazy(() => admin().then((m) => ({ default: m.AdminOrderPage })))
const AdminOrdersPage = lazy(() => admin().then((m) => ({ default: m.AdminOrdersPage })))
const AuthorsPage = lazy(() => admin().then((m) => ({ default: m.AuthorsPage })))
const BookFormPage = lazy(() => admin().then((m) => ({ default: m.BookFormPage })))
const BookStockPage = lazy(() => admin().then((m) => ({ default: m.BookStockPage })))
const BooksPage = lazy(() => admin().then((m) => ({ default: m.BooksPage })))
const DashboardPage = lazy(() => admin().then((m) => ({ default: m.DashboardPage })))
const GenresPage = lazy(() => admin().then((m) => ({ default: m.GenresPage })))
const NewSalePage = lazy(() => admin().then((m) => ({ default: m.NewSalePage })))
const UsersPage = lazy(() => admin().then((m) => ({ default: m.UsersPage })))

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CartProvider>
          <WishlistProvider>
            <BrowserRouter>
              <Routes>
                <Route element={<StoreLayout />}>
                  <Route index element={<CatalogPage />} />
                  <Route path="books/:id" element={<KeyedById><BookPage /></KeyedById>} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage />} />
                  <Route path="cart" element={<CartPage />} />
                  <Route path="wishlist" element={<WishlistPage />} />
                  <Route path="checkout" element={<CheckoutPage />} />
                  <Route path="orders" element={<MyOrdersPage />} />
                  <Route path="orders/:id" element={<KeyedById><OrderPage /></KeyedById>} />
                  <Route path="*" element={<NotFoundPage />} />
                </Route>
                <Route
                  path="/admin"
                  element={
                    <RequireAdmin>
                      <Suspense fallback={<div className="center muted">Loading…</div>}>
                        <AdminLayout />
                      </Suspense>
                    </RequireAdmin>
                  }
                >
                  <Route index element={<DashboardPage />} />
                  <Route path="users" element={<UsersPage />} />
                  <Route path="books" element={<BooksPage />} />
                  <Route path="books/new" element={<BookFormPage />} />
                  <Route path="books/:id/edit" element={<KeyedById><BookFormPage /></KeyedById>} />
                  <Route path="books/:id/stock" element={<KeyedById><BookStockPage /></KeyedById>} />
                  <Route path="authors" element={<AuthorsPage />} />
                  <Route path="genres" element={<GenresPage />} />
                  <Route path="orders" element={<AdminOrdersPage />} />
                  <Route path="orders/:id" element={<KeyedById><AdminOrderPage /></KeyedById>} />
                  <Route path="sales/new" element={<NewSalePage />} />
                  <Route path="*" element={<NotFoundPage admin />} />
                </Route>
              </Routes>
            </BrowserRouter>
          </WishlistProvider>
        </CartProvider>
      </AuthProvider>
    </ErrorBoundary>
  )
}
