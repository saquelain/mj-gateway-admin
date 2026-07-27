import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../../lib/apiClient'

export const Route = createFileRoute('/dashboard/')({ component: Overview })

interface Stats {
  total_clients: number
  pending_kyc: string
  verified_clients: string
  pending_topups: number
  total_api_calls: number
  total_revenue: string
}

function Overview() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    apiFetch<Stats>('/admin/stats/overview')
      .then(setStats)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load stats'))
      .finally(() => setLoading(false))
  }, [])

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>
  if (!stats) return null

  return (
    <div>
      <h1 className="mb-6 text-2xl font-bold">Overview</h1>
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total Clients" value={stats.total_clients} />
        <StatCard label="Pending KYC" value={stats.pending_kyc} highlight="yellow" />
        <StatCard label="Verified Clients" value={stats.verified_clients} highlight="green" />
        <StatCard label="Pending Top-ups" value={stats.pending_topups} highlight="yellow" />
        <StatCard label="Total API Calls" value={stats.total_api_calls} />
        <StatCard label="Total Revenue" value={`₹${stats.total_revenue}`} highlight="green" />
      </div>
    </div>
  )
}

function StatCard({ label, value, highlight }: { label: string; value: string | number; highlight?: 'green' | 'yellow' }) {
  const colors = {
    green: 'text-green-700',
    yellow: 'text-yellow-700',
  }
  return (
    <div className="rounded bg-white p-4 shadow-sm">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`mt-1 text-2xl font-bold ${highlight ? colors[highlight] : 'text-gray-900'}`}>{value}</p>
    </div>
  )
}