import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../../lib/apiClient'

export const Route = createFileRoute('/dashboard/topups')({ component: TopupApprovals })

interface TopupRequest {
  id: number
  clientId: number
  clientName: string
  amount: string
  bankRef: string
  transferMode: string | null
  transferDate: string | null
  status: string
  createdAt: string
}

function TopupApprovals() {
  const [topups, setTopups] = useState<TopupRequest[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [actioningId, setActioningId] = useState<number | null>(null)

  function load() {
    return apiFetch<{ topupRequests: TopupRequest[] }>('/admin/topups?status=pending')
      .then((res) => setTopups(res.topupRequests))
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  async function handleApprove(id: number) {
    setActioningId(id)
    try {
      await apiFetch(`/admin/topups/${id}/approve`, { method: 'POST' })
      await load()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Approval failed')
    } finally {
      setActioningId(null)
    }
  }

  async function handleReject(id: number) {
    const remarks = prompt('Reason for rejection (optional):') ?? ''
    setActioningId(id)
    try {
      await apiFetch(`/admin/topups/${id}/reject`, { method: 'POST', body: { remarks } })
      await load()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Rejection failed')
    } finally {
      setActioningId(null)
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div>
      <h1 className="mb-4 text-2xl font-bold">Top-up Approvals</h1>
      <table className="w-full border-collapse bg-white text-left text-sm shadow-sm">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="px-4 py-2">Client</th>
            <th className="px-4 py-2">Amount</th>
            <th className="px-4 py-2">Bank Ref</th>
            <th className="px-4 py-2">Mode</th>
            <th className="px-4 py-2">Transfer Date</th>
            <th className="px-4 py-2">Submitted</th>
            <th className="px-4 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {topups.map((t) => (
            <tr key={t.id} className="border-b hover:bg-gray-50">
              <td className="px-4 py-2">{t.clientName}</td>
              <td className="px-4 py-2 font-medium">₹{t.amount}</td>
              <td className="px-4 py-2">{t.bankRef}</td>
              <td className="px-4 py-2 uppercase">{t.transferMode ?? '—'}</td>
              <td className="px-4 py-2">{t.transferDate ? new Date(t.transferDate).toLocaleDateString() : '—'}</td>
              <td className="px-4 py-2 text-gray-500">{new Date(t.createdAt).toLocaleString()}</td>
              <td className="px-4 py-2">
                <div className="flex gap-2">
                  <button
                    onClick={() => handleApprove(t.id)}
                    disabled={actioningId === t.id}
                    className="rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700 disabled:opacity-50"
                  >
                    Approve
                  </button>
                  <button
                    onClick={() => handleReject(t.id)}
                    disabled={actioningId === t.id}
                    className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700 disabled:opacity-50"
                  >
                    Reject
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {topups.length === 0 && <p className="mt-4 text-center text-gray-400">No pending top-up requests</p>}
    </div>
  )
}