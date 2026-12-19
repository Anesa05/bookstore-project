import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider } from './auth/AuthContext'
import { RequireAdmin } from './auth/RequireAdmin'
import { AdminLayout } from './pages/AdminLayout'
import { AuthorsPage } from './pages/AuthorsPage'
import { BookFormPage } from './pages/BookFormPage'
import { BookStockPage } from './pages/BookStockPage'
import { BooksPage } from './pages/BooksPage'
import { ComingSoonPage } from './pages/ComingSoonPage'
import { DashboardPage } from './pages/DashboardPage'
import { GenresPage } from './pages/GenresPage'
import { LoginPage } from './pages/LoginPage'
import { UsersPage } from './pages/UsersPage'

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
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
            <Route path="books/:id/edit" element={<BookFormPage />} />
            <Route path="books/:id/stock" element={<BookStockPage />} />
            <Route path="authors" element={<AuthorsPage />} />
            <Route path="genres" element={<GenresPage />} />
            <Route path="orders" element={<ComingSoonPage title="Orders" />} />
          </Route>
          <Route path="*" element={<Navigate to="/admin" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}
