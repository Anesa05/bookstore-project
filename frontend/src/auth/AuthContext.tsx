import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, ApiError, SESSION_EXPIRED_EVENT, tokenStore, type User } from '../api'
import { AuthContext } from './useAuth'

/** How long to wait before asking again who we are, if the server didn't answer. */
const RETRY_MS = 5000

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  // Only loading if a token is saved and we still need to check it
  const [loading, setLoading] = useState(() => !!tokenStore.get())
  const [sessionExpired, setSessionExpired] = useState(false)

  // Any request that finds the login expired clears the user here
  useEffect(() => {
    const onExpired = () => {
      setUser(null)
      setSessionExpired(true)
    }
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired)
  }, [])

  // On page load, if a token is saved, ask the backend who we are.
  // Only a 401 ends the login (api() handles it). If the server is down or
  // restarting, keep the token and try again, so nobody is logged out by it.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined
    let cancelled = false
    async function restore() {
      if (!tokenStore.get()) return setLoading(false)
      try {
        const me = await api<User>('/auth/me')
        if (!cancelled) setUser(me)
      } catch (err) {
        const refused = err instanceof ApiError && err.status === 401
        if (!cancelled && !refused) timer = setTimeout(restore, RETRY_MS)
      }
      if (!cancelled) setLoading(false)
    }
    void restore()
    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [])

  const login = useCallback(async (login: string, password: string) => {
    const res = await api<{ accessToken: string; user: User }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ login, password }),
    })
    tokenStore.set(res.accessToken)
    setUser(res.user)
    setSessionExpired(false)
    return res.user
  }, [])

  const register = useCallback(async (input: { name: string; email: string; password: string }) => {
    const res = await api<{ accessToken: string; user: User }>('/auth/register', {
      method: 'POST',
      body: JSON.stringify(input),
    })
    tokenStore.set(res.accessToken)
    setUser(res.user)
    return res.user
  }, [])

  const logout = useCallback(() => {
    tokenStore.clear()
    setUser(null)
  }, [])

  return <AuthContext.Provider value={{ user, loading, sessionExpired, login, register, logout }}>{children}</AuthContext.Provider>
}
