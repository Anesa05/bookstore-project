import { Link, NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'

const links = [
  { to: '/admin', label: 'Dashboard', end: true },
  { to: '/admin/books', label: 'Books' },
  { to: '/admin/authors', label: 'Authors' },
  { to: '/admin/genres', label: 'Genres' },
  { to: '/admin/orders', label: 'Orders', soon: true },
  { to: '/admin/users', label: 'Users' },
]

export function AdminLayout() {
  const { user, logout } = useAuth()
  return (
    <div className="admin">
      <aside className="sidebar">
        <div className="brand">📚 Bookstore</div>
        <Link to="/" className="view-shop">
          ← View the shop
        </Link>
        <nav>
          {links.map((l) => (
            <NavLink key={l.to} to={l.to} end={l.end}>
              {l.label}
              {l.soon && <span className="pill">soon</span>}
            </NavLink>
          ))}
        </nav>
        <div className="me">
          <div>{user?.name}</div>
          <div className="muted small">{user?.email}</div>
          <button className="ghost" onClick={logout}>
            Log out
          </button>
        </div>
      </aside>
      <main className="content">
        <Outlet />
      </main>
    </div>
  )
}
