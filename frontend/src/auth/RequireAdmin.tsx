import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './useAuth'

/** Shows its children only to a logged-in admin. Guests go to /login, customers to the shop. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="center muted">Loading…</div>
  if (!user) return <Navigate to="/login?next=/admin" replace />
  if (user.role !== 'ADMIN') return <Navigate to="/" replace />
  return children
}
