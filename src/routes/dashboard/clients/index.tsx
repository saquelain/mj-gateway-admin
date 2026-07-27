import { createFileRoute, Link } from '@tanstack/react-router'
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

  useEffect(() => {
    apiFetch<{ clients: ClientRow[] }>('/admin/clients')
      .then((data) => setClients(data.clients))
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load clients'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Clients</h1>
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