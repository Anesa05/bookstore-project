import { Link } from 'react-router-dom'
import { usePageTitle } from './PageTitle'

/** Shown for any address that isn't a page (inside the shop or the admin panel). */
export function NotFoundPage({ admin = false }: { admin?: boolean }) {
  usePageTitle('Page not found')

  return (
    <div className="card empty">
      <h1>Page not found</h1>
      <p className="muted">This page doesn't exist. The link may be old or mistyped.</p>
      <Link className="button" to={admin ? '/admin' : '/'}>
        {admin ? 'Back to the dashboard' : 'Browse books'}
      </Link>
    </div>
  )
}
