import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { usePageTitle } from '../PageTitle'

export function RegisterPage() {
  const { user, register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const nextParam = params.get('next')
  const next = nextParam?.startsWith('/') && !nextParam.startsWith('//') && !nextParam.startsWith('/admin') ? nextParam : '/'
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' })
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  usePageTitle('Sign up')

  if (user) return <Navigate to={user.role === 'ADMIN' ? '/admin' : next} replace />

  const set = (field: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm((f) => ({ ...f, [field]: e.target.value }))

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    if (form.password !== form.confirm) {
      setError('The two passwords do not match.')
      return
    }
    setError(null)
    setBusy(true)
    try {
      await register({ name: form.name, email: form.email, password: form.password })
      navigate(next, { replace: true })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign up failed')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="auth-page">
      <form className="card login" onSubmit={onSubmit}>
        <h1>Create an account</h1>
        <label>
          Name
          <input value={form.name} onChange={set('name')} autoComplete="name" maxLength={100} autoFocus required />
        </label>
        <label>
          Email
          <input type="email" value={form.email} onChange={set('email')} autoComplete="email" maxLength={255} required />
        </label>
        <label>
          <span>
            Password <span className="muted small">(at least 8 characters)</span>
          </span>
          <input
            type="password"
            value={form.password}
            onChange={set('password')}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        <label>
          Repeat password
          <input
            type="password"
            value={form.confirm}
            onChange={set('confirm')}
            autoComplete="new-password"
            minLength={8}
            maxLength={72}
            required
          />
        </label>
        {error && <p className="error">{error}</p>}
        <button type="submit" disabled={busy}>
          {busy ? 'Creating account…' : 'Sign up'}
        </button>
        <p className="muted small center-text">
          Already have an account? <Link to="/login">Log in</Link>
        </p>
      </form>
    </div>
  )
}
