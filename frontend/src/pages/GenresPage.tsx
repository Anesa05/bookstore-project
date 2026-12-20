import { useState, type FormEvent } from 'react'
import { api, type Genre } from '../api'
import { useList } from '../hooks/useList'
import { usePageTitle } from '../PageTitle'

export function GenresPage() {
  const { items: genres, error, loading, reload } = useList<Genre>('/genres')
  const [name, setName] = useState('')
  const [editing, setEditing] = useState<Genre | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function startEdit(genre: Genre) {
    setEditing(genre)
    setName(genre.name)
    setFormError(null)
  }

  function reset() {
    setEditing(null)
    setName('')
    setFormError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFormError(null)
    try {
      await api(editing ? `/genres/${editing.id}` : '/genres', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ name }),
      })
      reset()
      await reload()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  async function remove(genre: Genre) {
    if (!confirm(`Delete the genre "${genre.name}"?`)) return
    setDeleteError(null)
    try {
      await api(`/genres/${genre.id}`, { method: 'DELETE' })
      if (editing?.id === genre.id) reset()
      await reload()
    } catch (err) {
      // e.g. 409 "Cannot delete: genre still has 3 book(s)"
      setDeleteError(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  usePageTitle('Genres · Admin')

  return (
    <>
      <h1>Genres</h1>
      <p className="muted">The shelves of the shop. Customers filter the catalog by genre.</p>

      <form className="card form" onSubmit={onSubmit}>
        <h2>{editing ? `Rename “${editing.name}”` : 'Add a genre'}</h2>
        <label>
          Name
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={50} required />
        </label>
        {formError && <p className="error">{formError}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save' : 'Add genre'}
          </button>
          {editing && (
            <button type="button" className="secondary" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        {error && <p className="error">Could not load genres: {error}</p>}
        {deleteError && <p className="error">{deleteError}</p>}
        {loading && <p className="muted">Loading…</p>}
        {genres?.length === 0 && <p className="muted">No genres yet. Add the first one above.</p>}
        {genres && genres.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {genres.map((g) => (
                <tr key={g.id} className={editing?.id === g.id ? 'selected' : ''}>
                  <td>{g.name}</td>
                  <td className="right row-actions">
                    <button className="secondary small-btn" onClick={() => startEdit(g)}>
                      Edit
                    </button>
                    <button className="danger small-btn" onClick={() => remove(g)}>
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  )
}
