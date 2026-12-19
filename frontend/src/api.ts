export type Role = 'ADMIN' | 'CUSTOMER'

export interface User {
  id: number
  name: string
  email: string
  username: string | null
  role: Role
  createdAt: string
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
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = tokenStore.get()
  const res = await fetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  })
  if (!res.ok) {
    const body = await res.json().catch(() => ({}))
    const msg = Array.isArray(body.message) ? body.message.join(', ') : body.message
    throw new ApiError(res.status, msg ?? res.statusText)
  }
  return res.json() as Promise<T>
}
