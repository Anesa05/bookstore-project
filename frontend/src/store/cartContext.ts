import { createContext, useContext } from 'react'
import type { Cart } from '../api'

export interface CartState {
  /** null while loading, or when nobody is logged in */
  cart: Cart | null
  add: (bookId: number, quantity?: number) => Promise<void>
  setQuantity: (itemId: number, quantity: number) => Promise<void>
  remove: (itemId: number) => Promise<void>
  refresh: () => Promise<void>
}

export const CartContext = createContext<CartState | null>(null)

export function useCart() {
  const ctx = useContext(CartContext)
  if (!ctx) throw new Error('useCart must be used inside CartProvider')
  return ctx
}
