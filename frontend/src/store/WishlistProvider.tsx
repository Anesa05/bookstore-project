import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { api, type Wishlist } from '../api'
import { useAuth } from '../auth/useAuth'
import { WishlistContext } from './wishlistContext'

/** Knows which books the logged-in user saved, so every heart in the shop shows the right state. */
export function WishlistProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const [savedIds, setSavedIds] = useState<Set<number>>(new Set())
  const userId = user?.id

  useEffect(() => {
    if (!userId) return
    let cancelled = false
    api<Wishlist>('/wishlist')
      .then((w) => !cancelled && setSavedIds(new Set(w.bookIds)))
      .catch(() => {})
    return () => {
      cancelled = true
      setSavedIds(new Set())
    }
  }, [userId])

  const setSaved = (bookId: number, saved: boolean) =>
    setSavedIds((prev) => {
      const next = new Set(prev)
      if (saved) next.add(bookId)
      else next.delete(bookId)
      return next
    })

  const toggle = useCallback(
    async (bookId: number) => {
      const save = !savedIds.has(bookId)
      setSaved(bookId, save) // show it at once ("optimistic update")
      try {
        await api(`/wishlist/${bookId}`, { method: save ? 'PUT' : 'DELETE' })
      } catch (err) {
        setSaved(bookId, !save) // the server said no: put the heart back
        throw err
      }
    },
    [savedIds],
  )

  return <WishlistContext.Provider value={{ savedIds, toggle }}>{children}</WishlistContext.Provider>
}
