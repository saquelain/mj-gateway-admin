import { createFileRoute, Link, useNavigate } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../../../lib/apiClient'

export const Route = createFileRoute('/dashboard/clients/')({ component: Clients })

interface ClientRow {
  id: number
  name: string
  companyName: string | null
  email: string
  kycStatus: string
  status: string
  createdAt: string
}

function Clients() {
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const navigate = useNavigate()
  const [showForm, setShowForm] = useState(false)
  const [creating, setCreating] = useState(false)
  const [form, setForm] = useState({ name: '', companyName: '', email: '', phone: '' })
  const [createdInfo, setCreatedInfo] = useState<{ clientId: number; tempPassword: string } | null>(null)

  useEffect(() => {
    apiFetch<{ clients: ClientRow[] }>('/admin/clients')
      .then((data) => setClients(data.clients))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load clients'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      const res = await apiFetch<{ clientId: number; tempPassword: string }>('/admin/clients', {
        method: 'POST',
        body: form,
      })
      setCreatedInfo(res)
      setForm({ name: '', companyName: '', email: '', phone: '' })
      setShowForm(false)
      // Refresh the list
      const data = await apiFetch<{ clients: ClientRow[] }>('/admin/clients')
      setClients(data.clients)
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to create client')
    } finally {
      setCreating(false)
    }
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Clients</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : '+ New Client'}
        </button>
      </div>

      {createdInfo && (
        <div className="mb-4 rounded border border-yellow-300 bg-yellow-50 p-3 text-sm">
          <p className="font-medium text-yellow-800">
            Client created (ID: {createdInfo.clientId}). Temporary password — save this now:
          </p>
          <code className="mt-1 block rounded bg-white p-2 text-xs">{createdInfo.tempPassword}</code>
          <button onClick={() => setCreatedInfo(null)} className="mt-2 text-xs text-yellow-700 underline">
            Dismiss
          </button>
        </div>
      )}

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 grid grid-cols-2 gap-3 rounded bg-white p-4 shadow-sm">
          <div>
            <label className="mb-1 block text-xs text-gray-500">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Company Name</label>
            <input
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Email *</label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Phone</label>
            <input
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div className="col-span-2">
            <button
              type="submit"
              disabled={creating}
              className="rounded bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700 disabled:opacity-50"
            >
              {creating ? 'Creating...' : 'Create Client'}
            </button>
          </div>
        </form>
      )}
      <table className="w-full border-collapse bg-white text-left text-sm shadow-sm">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="px-4 py-2">Name</th>
            <th className="px-4 py-2">Company</th>
            <th className="px-4 py-2">Email</th>
            <th className="px-4 py-2">KYC</th>
            <th className="px-4 py-2">Status</th>
          </tr>
        </thead>
        <tbody>
          {clients.map((c) => (
            <tr key={c.id} className="border-b hover:bg-gray-50">
              <td className="px-4 py-2">
                <Link to="/dashboard/clients/$clientId" params={{ clientId: String(c.id) }} className="text-blue-600 hover:underline">
                  {c.name}
                </Link>
              </td>
              <td className="px-4 py-2">{c.companyName ?? '—'}</td>
              <td className="px-4 py-2">{c.email}</td>
              <td className="px-4 py-2">
                <KycBadge status={c.kycStatus} />
              </td>
              <td className="px-4 py-2 capitalize">{c.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function KycBadge({ status }: { status: string }) {
  const colors: Record<string, string> = {
    verified: 'bg-green-100 text-green-700',
    pending: 'bg-yellow-100 text-yellow-700',
    submitted: 'bg-blue-100 text-blue-700',
    rejected: 'bg-red-100 text-red-700',
  }
  return (
    <span className={`rounded px-2 py-1 text-xs font-medium ${colors[status] ?? 'bg-gray-100 text-gray-700'}`}>
      {status}
    </span>
  )
}