import type { FormEvent } from 'react'
import { Link, NavLink, Outlet, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth'
import { useCart } from './cartContext'

/** The public shop: header with search, cart and account; the page below. */
export function StoreLayout() {
  const { user, logout } = useAuth()
  const { cart } = useCart()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const urlSearch = params.get('search') ?? ''

  function onSearch(e: FormEvent) {
    e.preventDefault()
    const q = String(new FormData(e.currentTarget as HTMLFormElement).get('q') ?? '').trim()
    navigate(q ? `/?search=${encodeURIComponent(q)}` : '/')
  }

  return (
    <div className="store">
      <header className="store-header">
        <div className="store-header-inner">
          <Link to="/" className="store-logo">
            📚 Bookstore
          </Link>
          <form className="store-search" onSubmit={onSearch} role="search">
            <input
              type="search"
              placeholder="Search books or authors…"
              name="q"
              // key resets the box when the URL search changes (e.g. back button)
              key={urlSearch}
              defaultValue={urlSearch}
              aria-label="Search books"
            />
          </form>
          <nav className="store-nav">
            <NavLink to="/cart" className="cart-link">
              🛒 Cart
              {!!cart?.count && <span className="cart-count">{cart.count}</span>}
            </NavLink>
            {user ? (
              <>
                <NavLink to="/wishlist">Wishlist</NavLink>
                <NavLink to="/orders">My orders</NavLink>
                {user.role === 'ADMIN' && <NavLink to="/admin">Admin panel</NavLink>}
                <span className="store-user" title={user.email}>
                  Hi, {user.name.split(' ')[0]}
                </span>
                <button
                  className="link-btn"
                  onClick={() => {
                    logout()
                    navigate('/')
                  }}
                >
                  Log out
                </button>
              </>
            ) : (
              <>
                <NavLink to="/login">Log in</NavLink>
                <Link to="/register" className="button small-btn">
                  Sign up
                </Link>
              </>
            )}
          </nav>
        </div>
      </header>
      <main className="store-main">
        <Outlet />
      </main>
      <footer className="store-footer">
        <span>📚 Bookstore: online and in our shop.</span>
        <span className="muted">A portfolio project. Payments are simulated.</span>
      </footer>
    </div>
  )
}
