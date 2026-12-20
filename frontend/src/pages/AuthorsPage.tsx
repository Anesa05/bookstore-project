import { useState, type FormEvent } from 'react'
import { api, type Author } from '../api'
import { useList } from '../hooks/useList'
import { usePageTitle } from '../PageTitle'

const empty = { name: '', bio: '' }

export function AuthorsPage() {
  const { items: authors, error, loading, reload } = useList<Author>('/authors')
  const [form, setForm] = useState(empty)
  const [editing, setEditing] = useState<Author | null>(null)
  const [busy, setBusy] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  function startEdit(author: Author) {
    setEditing(author)
    setForm({ name: author.name, bio: author.bio ?? '' })
    setFormError(null)
  }

  function reset() {
    setEditing(null)
    setForm(empty)
    setFormError(null)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setFormError(null)
    try {
      await api(editing ? `/authors/${editing.id}` : '/authors', {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify({ name: form.name, bio: form.bio.trim() || null }),
      })
      reset()
      await reload()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  async function remove(author: Author) {
    if (!confirm(`Delete the author "${author.name}"?`)) return
    setDeleteError(null)
    try {
      await api(`/authors/${author.id}`, { method: 'DELETE' })
      if (editing?.id === author.id) reset()
      await reload()
    } catch (err) {
      // e.g. 409 "Cannot delete: author still has 2 book(s)"
      setDeleteError(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  usePageTitle('Authors · Admin')

  return (
    <>
      <h1>Authors</h1>

      <form className="card form" onSubmit={onSubmit}>
        <h2>{editing ? `Edit “${editing.name}”` : 'Add an author'}</h2>
        <label>
          Name
          <input
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            maxLength={150}
            required
          />
        </label>
        <label>
          <span>
            Short bio <span className="muted small">(optional)</span>
          </span>
          <textarea
            value={form.bio}
            onChange={(e) => setForm({ ...form, bio: e.target.value })}
            rows={3}
            maxLength={5000}
          />
        </label>
        {formError && <p className="error">{formError}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Saving…' : editing ? 'Save' : 'Add author'}
          </button>
          {editing && (
            <button type="button" className="secondary" onClick={reset}>
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="card">
        {error && <p className="error">Could not load authors: {error}</p>}
        {deleteError && <p className="error">{deleteError}</p>}
        {loading && <p className="muted">Loading…</p>}
        {authors?.length === 0 && <p className="muted">No authors yet. Add the first one above.</p>}
        {authors && authors.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Bio</th>
                <th className="right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {authors.map((a) => (
                <tr key={a.id} className={editing?.id === a.id ? 'selected' : ''}>
                  <td className="nowrap">{a.name}</td>
                  <td className="muted small">{a.bio}</td>
                  <td className="right row-actions">
                    <button className="secondary small-btn" onClick={() => startEdit(a)}>
                      Edit
                    </button>
                    <button className="danger small-btn" onClick={() => remove(a)}>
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
