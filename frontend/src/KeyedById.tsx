import { Fragment, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'

/**
 * Starts the page fresh when the :id in the URL changes (e.g. Back from one
 * book to another), so no data from the previous item is shown, even briefly.
 */
export function KeyedById({ children }: { children: ReactNode }) {
  const { id } = useParams()
  return <Fragment key={id}>{children}</Fragment>
}
