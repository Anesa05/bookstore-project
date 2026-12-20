import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { KeyedById } from './KeyedById'
import { NotFoundPage } from './NotFoundPage'
import { AuthProvider } from './auth/AuthContext'
import { RequireAdmin } from './auth/RequireAdmin'
import { AdminLayout } from './pages/AdminLayout'
import { AdminOrderPage } from './pages/AdminOrderPage'
import { AdminOrdersPage } from './pages/AdminOrdersPage'
import { AuthorsPage } from './pages/AuthorsPage'
import { BookFormPage } from './pages/BookFormPage'
import { BookStockPage } from './pages/BookStockPage'
import { BooksPage } from './pages/BooksPage'
import { DashboardPage } from './pages/DashboardPage'
import { GenresPage } from './pages/GenresPage'
import { NewSalePage } from './pages/NewSalePage'
import { LoginPage } from './pages/LoginPage'
import { RegisterPage } from './pages/RegisterPage'
import { UsersPage } from './pages/UsersPage'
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

export default function App() {
  return (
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
                <AdminLayout />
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
  )
}
