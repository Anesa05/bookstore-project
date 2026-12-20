import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, type Cart } from '../api'
import { useAuth } from '../auth/useAuth'
import { CartContext } from './cartContext'

/** Holds the logged-in user's cart, so the header badge and the pages share it. */
export function CartProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [cart, setCart] = useState<Cart | null>(null)
  const userId = user?.id

  const refresh = useCallback(async () => {
    if (!userId) return
    setCart(await api<Cart>('/cart'))
  }, [userId])

  // Load the cart when someone logs in; forget it when they log out
  useEffect(() => {
    if (!userId) return
    let cancelled = false
    api<Cart>('/cart')
      .then((c) => !cancelled && setCart(c))
      .catch(() => !cancelled && setCart(null))
    return () => {
      cancelled = true
      setCart(null)
    }
  }, [userId])

  // Each call answers with the whole cart, so we just store what comes back
  const add = useCallback(async (bookId: number, quantity = 1) => {
    setCart(await api<Cart>('/cart', { method: 'POST', body: JSON.stringify({ bookId, quantity }) }))
  }, [])

  const setQuantity = useCallback(async (itemId: number, quantity: number) => {
    setCart(await api<Cart>(`/cart/${itemId}`, { method: 'PATCH', body: JSON.stringify({ quantity }) }))
  }, [])

  const remove = useCallback(
    async (itemId: number) => {
      await api(`/cart/${itemId}`, { method: 'DELETE' })
      await refresh()
    },
    [refresh],
  )

  return (
    <CartContext.Provider value={{ cart, add, setQuantity, remove, refresh }}>{children}</CartContext.Provider>
  )
}
