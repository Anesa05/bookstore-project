import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import type { User } from '../api'
import { useAuth } from '../auth/useAuth'
import { usePageTitle } from '../PageTitle'

/** Only follow "next" links inside this site, never to another website. */
function safeNext(next: string | null): string | null {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}

/** One login page for everyone: admins go to the admin panel, customers back to the shop. */
export function LoginPage() {
  const { user, login, sessionExpired } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const next = safeNext(params.get('next'))
  const [login_, setLogin] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const destination = (u: User) =>
    u.role === 'ADMIN' ? (next?.startsWith('/admin') ? next : '/admin') : next && !next.startsWith('/admin') ? next : '/'

  usePageTitle('Log in')

  if (user) return <Navigate to={destination(user)} replace />

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setBusy(true)
    try {
      const u = await login(login_, password)
      navigate(destination(u), { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="card login" onSubmit={onSubmit}>
        <h1>Log in</h1>
        {sessionExpired && !error && (
          <p className="notice" role="status">
            Your session has ended. Please log in again.
          </p>
        )}
        <label>
          Email or username
          <input value={login_} onChange={(e) => setLogin(e.target.value)} autoComplete="username" autoFocus required />
        </label>
        <label>
          Password
          <input
            type="password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? 'Logging in…' : 'Log in'}
        </button>
        <p className="muted small center-text">
          New here? <Link to={next ? `/register?next=${encodeURIComponent(next)}` : '/register'}>Create an account</Link>
        </p>
      </form>
    </div>
  )
}
