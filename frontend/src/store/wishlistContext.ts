import { createContext, useContext } from 'react'

export interface WishlistState {
  /** Ids of the saved books (empty when nobody is logged in) */
  savedIds: Set<number>
  /** Saves or unsaves a book. The heart changes at once; it flips back if the server says no. */
  toggle: (bookId: number) => Promise<void>
}

export const WishlistContext = createContext<WishlistState | null>(null)

export function useWishlist() {
  const ctx = useContext(WishlistContext)
  if (!ctx) throw new Error('useWishlist must be used inside WishlistProvider')
  return ctx
}
