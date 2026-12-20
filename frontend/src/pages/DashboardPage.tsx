import { useAuth } from '../auth/useAuth'
import { LowStockCard } from '../components/LowStockCard'

const progress = [
  { done: true, text: 'Backend (NestJS) and frontend (React) set up' },
  { done: true, text: 'MySQL database connected' },
  { done: true, text: 'Admin login with JWT and hashed passwords' },
  { done: true, text: 'Database migrations and demo data' },
  { done: true, text: 'Books, authors, genres and stock history (API)' },
  { done: true, text: 'Admin: authors and genres pages' },
  { done: true, text: 'Admin: books pages' },
  { done: true, text: 'Admin: stock page and low-stock alerts' },
  { done: true, text: 'Shop: catalog, book page and sign-up' },
  { done: true, text: 'Cart, checkout and demo payment' },
  { done: true, text: 'Admin: orders and status updates' },
  { done: true, text: 'Walk-in sales in the shop' },
  { done: true, text: 'Reviews and star ratings' },
  { done: false, text: 'Sales dashboard' },
]

export function DashboardPage() {
  const { user } = useAuth()
  return (
    <>
      <h1>Welcome, {user?.name}</h1>
      <p className="muted">This is the admin panel. New sections appear here as we build them.</p>
      <LowStockCard />
      <div className="card">
        <h2>Build progress</h2>
        <ul className="checklist">
          {progress.map((p) => (
            <li key={p.text} className={p.done ? 'done' : ''}>
              {p.done ? '✅' : '⬜'} {p.text}
            </li>
          ))}
        </ul>
      </div>
    </>
  )
}
