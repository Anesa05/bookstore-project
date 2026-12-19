import type { ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from './useAuth'

/** Shows its children only to a logged-in admin; otherwise sends to /login. */
export function RequireAdmin({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <div className="center muted">Loading…</div>
  if (!user || user.role !== 'ADMIN') return <Navigate to="/login" replace />
  return children
}
