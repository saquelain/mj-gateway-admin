import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../../../lib/apiClient'

export const Route = createFileRoute('/dashboard/clients/$clientId')({ component: ClientDetail })

interface ClientDetailData {
  id: number
  name: string
  companyName: string | null
  email: string
  phone: string | null
  gstin: string | null
  address: string | null
  kycStatus: string
  status: string
}

interface WalletData {
  walletId: number
  balance: string
  currency: string
}

function ClientDetail() {
    console.log('ClientDetail rendering, clientId:', Route.useParams())

  const { clientId } = Route.useParams()
  const [client, setClient] = useState<ClientDetailData | null>(null)
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    Promise.all([
      apiFetch<{ client: ClientDetailData }>(`/admin/clients/${clientId}`),
      apiFetch<WalletData>(`/admin/clients/${clientId}/wallet`),
    ])
      .then(([clientRes, walletRes]) => {
        setClient(clientRes.client)
        setWallet(walletRes)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load client'))
      .finally(() => setLoading(false))
  }, [clientId])

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>
  if (!client) return null

  return (
    <div>
      <h1 className="mb-1 text-2xl font-bold">{client.name}</h1>
      <p className="mb-6 text-gray-500">{client.companyName}</p>

      <div className="grid grid-cols-2 gap-6">
        <div className="rounded bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold text-gray-700">Client Info</h2>
          <dl className="space-y-1 text-sm">
            <Row label="Email" value={client.email} />
            <Row label="Phone" value={client.phone ?? '—'} />
            <Row label="GSTIN" value={client.gstin ?? '—'} />
            <Row label="KYC Status" value={client.kycStatus} />
            <Row label="Account Status" value={client.status} />
          </dl>
        </div>

        <div className="rounded bg-white p-4 shadow-sm">
          <h2 className="mb-3 font-semibold text-gray-700">Wallet</h2>
          {wallet && (
            <p className="text-3xl font-bold text-green-700">
              ₹{wallet.balance} <span className="text-sm font-normal text-gray-500">{wallet.currency}</span>
            </p>
          )}
        </div>
      </div>
    </div>
  )
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between">
      <dt className="text-gray-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  )
}