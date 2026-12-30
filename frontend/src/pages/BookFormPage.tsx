import { useEffect, useState, type FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { api, type Author, type Book, type Genre } from '../api'
import { useList } from '../hooks/useList'
import { usePageTitle } from '../PageTitle'

/** Next year: books are announced before they come out. */
const MAX_YEAR = new Date().getFullYear() + 1

/** Form values are kept as text while typing, and turned into numbers on save. */
interface FormState {
  title: string
  isbn: string
  authorId: string
  genreId: string
  price: string
  stock: string
  lowStockThreshold: string
  shelfLocation: string
  coverUrl: string
  publishedYear: string
  description: string
}

const empty: FormState = {
  title: '',
  isbn: '',
  authorId: '',
  genreId: '',
  price: '',
  stock: '0',
  lowStockThreshold: '5',
  shelfLocation: '',
  coverUrl: '',
  publishedYear: '',
  description: '',
}

function fromBook(b: Book): FormState {
  return {
    title: b.title,
    isbn: b.isbn,
    authorId: String(b.authorId),
    genreId: String(b.genreId),
    price: String(b.price),
    stock: String(b.stock),
    lowStockThreshold: String(b.lowStockThreshold),
    shelfLocation: b.shelfLocation ?? '',
    coverUrl: b.coverUrl ?? '',
    publishedYear: b.publishedYear ? String(b.publishedYear) : '',
    description: b.description ?? '',
  }
}

/** Create a book at /admin/books/new, edit one at /admin/books/:id/edit. */
export function BookFormPage() {
  const { id } = useParams()
  const isNew = !id
  const navigate = useNavigate()
  const authors = useList<Author>('/authors')
  const genres = useList<Genre>('/genres')
  const [form, setForm] = useState<FormState>(empty)
  const [book, setBook] = useState<Book | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [coverBroken, setCoverBroken] = useState(false)

  useEffect(() => {
    if (isNew) return
    api<Book>(`/books/${id}`)
      .then((b) => {
        setBook(b)
        setForm(fromBook(b))
      })
      .catch((e: Error) => setLoadError(e.message))
  }, [id, isNew])

  const set = (field: keyof FormState) => (e: { target: { value: string } }) => {
    setForm((f) => ({ ...f, [field]: e.target.value }))
    if (field === 'coverUrl') setCoverBroken(false)
  }

  async function onSubmit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const body = {
      title: form.title,
      isbn: form.isbn,
      authorId: Number(form.authorId),
      genreId: Number(form.genreId),
      price: Number(form.price),
      lowStockThreshold: Number(form.lowStockThreshold),
      shelfLocation: form.shelfLocation.trim() || null,
      coverUrl: form.coverUrl.trim() || null,
      publishedYear: form.publishedYear ? Number(form.publishedYear) : null,
      description: form.description.trim() || null,
      // Stock is only set when the book is created. After that it changes
      // through the stock history, so every change is recorded.
      ...(isNew ? { stock: Number(form.stock) } : {}),
    }
    try {
      await api(isNew ? '/books' : `/books/${id}`, {
        method: isNew ? 'POST' : 'PUT',
        body: JSON.stringify(body),
      })
      navigate('/admin/books')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save')
    } finally {
      setBusy(false)
    }
  }

  async function remove() {
    if (!book || !confirm(`Delete "${book.title}"? Its stock history is deleted too.`)) return
    try {
      await api(`/books/${book.id}`, { method: 'DELETE' })
      navigate('/admin/books')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete')
    }
  }

  usePageTitle(isNew ? 'New book · Admin' : `Edit ${book?.title ?? 'book'} · Admin`)

  if (loadError) {
    return (
      <>
        <h1>Edit book</h1>
        <p className="error">{loadError}</p>
        <Link to="/admin/books">← Back to books</Link>
      </>
    )
  }
  if (!isNew && !book) return <p className="muted">Loading…</p>

  const listsError = authors.error ?? genres.error

  return (
    <>
      <Link to="/admin/books" className="muted small">
        ← Back to books
      </Link>
      <h1>{isNew ? 'New book' : `Edit “${book?.title}”`}</h1>

      <form className="card form book-form" onSubmit={onSubmit}>
        <div className="grid-2">
          <label className="span-2">
            Title
            <input value={form.title} onChange={set('title')} maxLength={255} required />
          </label>
          <label>
            Author
            <select value={form.authorId} onChange={set('authorId')} required>
              <option value="">{authors.loading ? 'Loading…' : 'Choose an author'}</option>
              {authors.items?.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Genre
            <select value={form.genreId} onChange={set('genreId')} required>
              <option value="">{genres.loading ? 'Loading…' : 'Choose a genre'}</option>
              {genres.items?.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </label>
          {listsError && <p className="error span-2">Could not load authors or genres: {listsError}</p>}
          <label>
            ISBN
            <input value={form.isbn} onChange={set('isbn')} placeholder="978-0-14-143951-8" required />
          </label>
          <label>
            <span>
              Published year <span className="muted small">(optional)</span>
            </span>
            <input type="number" value={form.publishedYear} onChange={set('publishedYear')} min={1000} max={MAX_YEAR} />
          </label>
          <label>
            Price (€)
            <input type="number" value={form.price} onChange={set('price')} min={0} max={9999.99} step="0.01" required />
          </label>
          <label>
            <span>
              Shelf location <span className="muted small">(optional)</span>
            </span>
            <input value={form.shelfLocation} onChange={set('shelfLocation')} maxLength={50} placeholder="Fiction / B3" />
          </label>
          {isNew ? (
            <label>
              Copies in stock
              <input type="number" value={form.stock} onChange={set('stock')} min={0} step={1} required />
            </label>
          ) : (
            <div className="field-note">
              <span>Copies in stock</span>
              <strong>{book?.stock}</strong>
              <Link className="small" to={`/admin/books/${id}/stock`}>
                Log a delivery or correction →
              </Link>
            </div>
          )}
          <label>
            Low-stock alert below
            <input
              type="number"
              value={form.lowStockThreshold}
              onChange={set('lowStockThreshold')}
              min={0}
              step={1}
              required
            />
          </label>
          <label className="span-2">
            <span>
              Description <span className="muted small">(optional)</span>
            </span>
            <textarea value={form.description} onChange={set('description')} rows={4} maxLength={10000} />
          </label>
        </div>

        <div className="cover-field">
          <label>
            <span>
              Cover image URL <span className="muted small">(optional)</span>
            </span>
            <input type="url" value={form.coverUrl} onChange={set('coverUrl')} maxLength={500} placeholder="https://…" />
          </label>
          <div className="cover-preview">
            {form.coverUrl && !coverBroken ? (
              <img src={form.coverUrl} alt="Cover preview" onError={() => setCoverBroken(true)} />
            ) : (
              <span className="muted small">{coverBroken ? 'Image not found' : 'No cover'}</span>
            )}
          </div>
        </div>

        {error && <p className="error">{error}</p>}
        <div className="actions">
          <button type="submit" disabled={busy}>
            {busy ? 'Saving…' : isNew ? 'Create book' : 'Save changes'}
          </button>
          <Link className="button secondary" to="/admin/books">
            Cancel
          </Link>
          {!isNew && (
            <button type="button" className="danger push-right" onClick={remove}>
              Delete book
            </button>
          )}
        </div>
      </form>
    </>
  )
}
