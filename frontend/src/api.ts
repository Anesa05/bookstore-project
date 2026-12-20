export type Role = 'ADMIN' | 'CUSTOMER'

export interface User {
  id: number
  name: string
  email: string
  username: string | null
  role: Role
  createdAt: string
}

export interface Author {
  id: number
  name: string
  bio: string | null
}

export interface Genre {
  id: number
  name: string
}

export interface Book {
  id: number
  title: string
  isbn: string
  description: string | null
  price: number
  stock: number
  lowStockThreshold: number
  shelfLocation: string | null
  coverUrl: string | null
  publishedYear: number | null
  authorId: number
  genreId: number
  author: Author
  genre: Genre
  createdAt: string
}

/** One page of results, as GET /api/books returns it. */
export interface Page<T> {
  items: T[]
  total: number
  page: number
  pageSize: number
}

export const isLowStock = (b: Pick<Book, 'stock' | 'lowStockThreshold'>) => b.stock < b.lowStockThreshold

export const formatPrice = (n: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' }).format(n)

export type StockReason = 'DELIVERY' | 'SALE' | 'CORRECTION' | 'RETURN'

/** One row of a book's stock history. */
export interface StockMovement {
  id: number
  change: number
  stockAfter: number
  reason: StockReason
  note: string | null
  createdAt: string
  user: { id: number; name: string } | null
}

export interface CartLine {
  id: number
  quantity: number
  lineTotal: number
  notEnoughStock: boolean
  book: Pick<Book, 'id' | 'title' | 'price' | 'stock' | 'coverUrl'> & { author: Pick<Author, 'id' | 'name'> }
}

export interface Cart {
  items: CartLine[]
  count: number
  subtotal: number
}

export type Fulfillment = 'DELIVERY' | 'PICKUP'
export type OrderStatus =
  | 'PENDING'
  | 'SHIPPED'
  | 'DELIVERED'
  | 'READY_FOR_PICKUP'
  | 'PICKED_UP'
  | 'COMPLETED'
  | 'CANCELLED'

export interface ShippingAddress {
  fullName: string
  street: string
  city: string
  postalCode: string
  country: string
  phone?: string
}

export interface OrderItem {
  id: number
  bookId: number
  title: string
  quantity: number
  unitPrice: number
  lineTotal: number
  coverUrl: string | null
}

export interface Order {
  id: number
  channel: 'ONLINE' | 'IN_STORE'
  fulfillment: Fulfillment
  status: OrderStatus
  total: number
  shippingAddress: ShippingAddress | null
  paymentBrand: string | null
  paymentLast4: string | null
  createdAt: string
  items: OrderItem[]
  /** Admin views only */
  customer?: { id: number; name: string; email: string } | null
  /** Admin views only: where the order can go next */
  nextStatuses?: OrderStatus[]
}

export const statusLabel: Record<OrderStatus, string> = {
  PENDING: 'Pending',
  SHIPPED: 'Shipped',
  DELIVERED: 'Delivered',
  READY_FOR_PICKUP: 'Ready for pickup',
  PICKED_UP: 'Picked up',
  COMPLETED: 'Completed',
  CANCELLED: 'Cancelled',
}

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' })

export interface Review {
  id: number
  rating: number
  comment: string | null
  createdAt: string
  user: { id: number; name: string }
  verifiedPurchase: boolean
}

export interface ReviewSummary {
  average: number | null
  count: number
  breakdown: Record<1 | 2 | 3 | 4 | 5, number>
  items: Review[]
}

const TOKEN_KEY = 'bookstore.token'

export const tokenStore = {
  get: () => localStorage.getItem(TOKEN_KEY),
  set: (token: string) => localStorage.setItem(TOKEN_KEY, token),
  clear: () => localStorage.removeItem(TOKEN_KEY),
}

export class ApiError extends Error {
  status: number
  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

/** Small fetch wrapper: adds the JWT and turns error responses into ApiError. */
/** Fired when a logged-in request gets 401 (the login expired). AuthProvider listens. */
export const SESSION_EXPIRED_EVENT = 'bookstore:session-expired'

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  let res: Response
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...init.headers,
      },
    })
  } catch {
    // fetch only throws when there is no answer at all (offline, server down)
    throw new ApiError(0, "Can't reach the server. Check your connection and try again.")
  }
  if (!res.ok) {
    // Our token was refused: it expired or was revoked. Log out everywhere.
    if (res.status === 401 && token && path !== '/auth/login') {
      tokenStore.clear()
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT))
      throw new ApiError(401, 'Your session has ended. Please log in again.')
    }
    const body = await res.json().catch(() => ({}))
    const msg = Array.isArray(body.message) ? body.message.join('. ') : body.message
    if (res.status >= 500) {
      // Never show server internals; the details are in the server log
      throw new ApiError(res.status, 'Something went wrong on our side. Please try again in a moment.')
    }
    throw new ApiError(res.status, msg ?? res.statusText)
  }
  // 204 No Content (e.g. after a DELETE) has no body to parse
  if (res.status === 204) return undefined as T
  return res.json() as Promise<T>
}

export interface WishlistEntry {
  addedAt: string
  book: Pick<Book, 'id' | 'title' | 'price' | 'stock' | 'lowStockThreshold' | 'coverUrl'> & {
    author: Pick<Author, 'id' | 'name'>
  }
}

export interface Wishlist {
  items: WishlistEntry[]
  bookIds: number[]
}
