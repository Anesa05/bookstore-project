import { useEffect } from 'react'

/**
 * Sets the browser tab title, e.g. "Checkout · Bookstore".
 * Call it at the top of a page, before any early return (loading, errors),
 * so every state of the page has the right title.
 */
export function usePageTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Bookstore`
  }, [title])
}
