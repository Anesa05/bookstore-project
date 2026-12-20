import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, SESSION_EXPIRED_EVENT, tokenStore, type User } from '../api'
import { AuthContext } from './useAuth'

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

  // On page load, if a token is saved, ask the backend who we are
  useEffect(() => {
    if (!tokenStore.get()) return
    api<User>('/auth/me')
      .then(setUser)
      .catch(() => tokenStore.clear())
      .finally(() => setLoading(false))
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
