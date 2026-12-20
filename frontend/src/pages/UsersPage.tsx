import { useEffect, useState } from 'react'
import { api, type User } from '../api'
import { usePageTitle } from '../PageTitle'

export function UsersPage() {
  const [users, setUsers] = useState<User[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api<User[]>('/admin/users').then(setUsers).catch((e: Error) => setError(e.message))
  }, [])

  usePageTitle('Users · Admin')

  return (
    <>
      <h1>Users</h1>
      {error && <p className="error">{error}</p>}
      {!users && !error && <p className="muted">Loading…</p>}
      {users && (
        <div className="card">
          <table>
            <thead>
              <tr>
                <th>ID</th>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Joined</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.id}</td>
                  <td>{u.name}</td>
                  <td>{u.email}</td>
                  <td>
                    <span className={`pill ${u.role === 'ADMIN' ? 'admin-pill' : ''}`}>{u.role}</span>
                  </td>
                  <td>{new Date(u.createdAt).toLocaleDateString('en-GB', { dateStyle: 'medium' })}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}
