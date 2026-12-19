import { useCallback, useEffect, useState } from 'react'
import { api } from '../api'

/** Loads a list from the API and keeps loading/error state. Call reload() after a change. */
export function useList<T>(path: string) {
  const [items, setItems] = useState<T[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  const reload = useCallback(
    () =>
      api<T[]>(path)
        .then((data) => {
          setItems(data)
          setError(null)
        })
        .catch((e: Error) => setError(e.message)),
    [path],
  )

  useEffect(() => {
    void reload()
  }, [reload])

  return { items, error, loading: items === null && error === null, reload }
}
