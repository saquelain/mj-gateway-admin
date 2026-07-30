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

interface Transaction {
  id: number
  amount: string
  type: string
  reference: string | null
  balanceAfter: string
  notes: string | null
  createdAt: string
}

interface DocumentType {
  id: number
  code: string
  name: string
  isMandatory: boolean
}

interface ClientDocument {
  id: number
  docTypeId: number
  docTypeCode: string
  docTypeName: string
  fileName: string
  docNumber: string | null
  status: string
  remarks: string | null
  uploadedByType: string
  createdAt: string
}

interface ProductAccess {
  product_id: number
  code: string
  name: string
  default_price: string
  access_status: string | null
  effective_price: string
  custom_price: string | null
}

interface ApiKey {
  id: number
  keyPrefix: string
  label: string | null
  mode: string
  status: string
  lastUsedAt: string | null
  createdAt: string
}

function ClientDetail() {
    console.log('ClientDetail rendering, clientId:', Route.useParams())

  const { clientId } = Route.useParams()
  const [client, setClient] = useState<ClientDetailData | null>(null)
  const [wallet, setWallet] = useState<WalletData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [transactions, setTransactions] = useState<Transaction[]>([])
  const [documents, setDocuments] = useState<ClientDocument[]>([])
  const [docTypes, setDocTypes] = useState<DocumentType[]>([])
  const [uploadDocType, setUploadDocType] = useState('')
  const [uploadFile, setUploadFile] = useState<File | null>(null)
  const [uploadDocNumber, setUploadDocNumber] = useState('')
  const [uploading, setUploading] = useState(false)
  const [products, setProducts] = useState<ProductAccess[]>([])
  const [priceInputs, setPriceInputs] = useState<Record<number, string>>({})
  const [accessActioning, setAccessActioning] = useState<number | null>(null)
  const [apiKeys, setApiKeys] = useState<ApiKey[]>([])
  const [newKeyLabel, setNewKeyLabel] = useState('')
  const [justGeneratedKey, setJustGeneratedKey] = useState<string | null>(null)
  const [generatingKey, setGeneratingKey] = useState(false)
  const [newKeyMode, setNewKeyMode] = useState<'live' | 'test'>('live')

  function loadDocuments() {
    return apiFetch<{ documents: ClientDocument[] }>(`/admin/clients/${clientId}/documents`)
      .then((res) => setDocuments(res.documents))
  }

  function loadProducts() {
    return apiFetch<{ products: ProductAccess[] }>(`/admin/clients/${clientId}/access`)
      .then((res) => setProducts(res.products))
  }

  function loadApiKeys() {
    return apiFetch<{ keys: ApiKey[] }>(`/admin/clients/${clientId}/keys`)
      .then((res) => setApiKeys(res.keys))
  }

  useEffect(() => {
    Promise.all([
      apiFetch<{ client: ClientDetailData }>(`/admin/clients/${clientId}`),
      apiFetch<WalletData>(`/admin/clients/${clientId}/wallet`),
      apiFetch<{ transactions: Transaction[] }>(`/admin/clients/${clientId}/wallet/transactions?limit=20`),
      apiFetch<{ documentTypes: DocumentType[] }>(`/admin/clients/meta/document-types`),
      loadDocuments(),
      loadProducts(),
      loadApiKeys(),
    ])
      .then(([clientRes, walletRes, txRes, typesRes]) => {
        setClient(clientRes.client)
        setWallet(walletRes)
        setTransactions(txRes.transactions)
        setDocTypes(typesRes.documentTypes)
      })
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load client'))
      .finally(() => setLoading(false))
  }, [clientId])

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>
  if (!client) return null

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    if (!uploadFile || !uploadDocType) return
    setUploading(true)
  
    const formData = new FormData()
    formData.append('file', uploadFile)
    formData.append('docTypeCode', uploadDocType)
    if (uploadDocNumber) formData.append('docNumber', uploadDocNumber)
  
    try {
      await apiFetch(`/admin/clients/${clientId}/documents`, {
        method: 'POST',
        body: formData,
        isFormData: true,
      })
      setUploadFile(null)
      setUploadDocType('')
      setUploadDocNumber('')
      await loadDocuments()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Upload failed')
    } finally {
      setUploading(false)
    }
  }
  
  async function handleReview(docId: number, decision: 'verified' | 'rejected') {
    try {
      await apiFetch(`/admin/clients/${clientId}/documents/${docId}/review`, {
        method: 'PATCH',
        body: { decision },
      })
      await loadDocuments()
      // Refresh client info too, in case kycStatus changed
      const clientRes = await apiFetch<{ client: ClientDetailData }>(`/admin/clients/${clientId}`)
      setClient(clientRes.client)
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Review failed')
    }
  }

  async function handleGrantAccess(productCode: string) {
    setAccessActioning(productCode as any)
    try {
      await apiFetch(`/admin/clients/${clientId}/access`, {
        method: 'POST',
        body: { productCode },
      })
      await loadProducts()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to grant access')
    } finally {
      setAccessActioning(null)
    }
  }
  
  async function handleSetPrice(productCode: string, productId: number) {
    const price = priceInputs[productId]
    if (!price) return
    try {
      await apiFetch(`/admin/clients/${clientId}/pricing`, {
        method: 'PUT',
        body: { productCode, price: Number(price) },
      })
      await loadProducts()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to set price')
    }
  }

  async function handleGenerateKey(e: React.FormEvent) {
    e.preventDefault()
    setGeneratingKey(true)
    try {
      const res = await apiFetch<{ keyId: number; apiKey: string }>(`/admin/clients/${clientId}/keys`, {
        method: 'POST',
        body: { label: newKeyLabel || undefined, mode: newKeyMode },
      })
      setJustGeneratedKey(res.apiKey)
      setNewKeyLabel('')
      await loadApiKeys()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to generate key')
    } finally {
      setGeneratingKey(false)
    }
  }
  
  async function handleRevokeKey(keyId: number) {
    if (!confirm('Revoke this API key? This cannot be undone.')) return
    try {
      await apiFetch(`/admin/clients/${clientId}/keys/${keyId}/revoke`, { method: 'POST' })
      await loadApiKeys()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to revoke key')
    }
  }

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

      <div className="mt-6 rounded bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-gray-700">Recent Transactions</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2">Date</th>
              <th className="py-2">Type</th>
              <th className="py-2">Reference</th>
              <th className="py-2 text-right">Amount</th>
              <th className="py-2 text-right">Balance After</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((t) => (
              <tr key={t.id} className="border-b">
                <td className="py-2">{new Date(t.createdAt).toLocaleString()}</td>
                <td className="py-2 capitalize">{t.type}</td>
                <td className="py-2 text-gray-500">{t.reference ?? '—'}</td>
                <td className={`py-2 text-right font-medium ${Number(t.amount) < 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {Number(t.amount) < 0 ? '' : '+'}{t.amount}
                </td>
                <td className="py-2 text-right">₹{t.balanceAfter}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {transactions.length === 0 && <p className="py-4 text-center text-gray-400">No transactions yet</p>}
      </div>

      <div className="mt-6 rounded bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-gray-700">KYC Documents</h2>

        <table className="mb-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2">Type</th>
              <th className="py-2">File</th>
              <th className="py-2">Doc Number</th>
              <th className="py-2">Status</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {documents.map((d) => (
              <tr key={d.id} className="border-b">
                <td className="py-2">{d.docTypeName}</td>
                <td className="py-2 text-gray-500">{d.fileName}</td>
                <td className="py-2">{d.docNumber ?? '—'}</td>
                <td className="py-2 capitalize">{d.status}</td>
                <td className="py-2">
                  {d.status === 'pending' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => handleReview(d.id, 'verified')}
                        className="rounded bg-green-600 px-2 py-1 text-xs text-white hover:bg-green-700"
                      >
                        Verify
                      </button>
                      <button
                        onClick={() => handleReview(d.id, 'rejected')}
                        className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {documents.length === 0 && <p className="mb-4 text-center text-gray-400">No documents uploaded yet</p>}

        <form onSubmit={handleUpload} className="flex items-end gap-3 border-t pt-4">
          <div>
            <label className="mb-1 block text-xs text-gray-500">Document Type</label>
            <select
              value={uploadDocType}
              onChange={(e) => setUploadDocType(e.target.value)}
              required
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            >
              <option value="">Select...</option>
              {docTypes.map((t) => (
                <option key={t.id} value={t.code}>{t.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Doc Number (optional)</label>
            <input
              value={uploadDocNumber}
              onChange={(e) => setUploadDocNumber(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">File</label>
            <input
              type="file"
              onChange={(e) => setUploadFile(e.target.files?.[0] ?? null)}
              required
              className="text-sm"
            />
          </div>
          <button
            type="submit"
            disabled={uploading}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {uploading ? 'Uploading...' : 'Upload'}
          </button>
        </form>
      </div>

      <div className="mt-6 rounded bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-gray-700">API Access & Pricing</h2>
        <table className="w-full text-left text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2">Product</th>
              <th className="py-2">Default Price</th>
              <th className="py-2">Effective Price</th>
              <th className="py-2">Access</th>
              <th className="py-2">Set Custom Price</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.product_id} className="border-b">
                <td className="py-2">{p.name}</td>
                <td className="py-2">₹{p.default_price}</td>
                <td className="py-2 font-medium">₹{p.effective_price}</td>
                <td className="py-2">
                  {p.access_status === 'active' ? (
                    <span className="rounded bg-green-100 px-2 py-1 text-xs text-green-700">Granted</span>
                  ) : (
                    <button
                      onClick={() => handleGrantAccess(p.code)}
                      className="rounded bg-blue-600 px-2 py-1 text-xs text-white hover:bg-blue-700"
                    >
                      Grant Access
                    </button>
                  )}
                </td>
                <td className="py-2">
                  <div className="flex gap-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder={p.effective_price}
                      value={priceInputs[p.product_id] ?? ''}
                      onChange={(e) => setPriceInputs({ ...priceInputs, [p.product_id]: e.target.value })}
                      className="w-20 rounded border border-gray-300 px-2 py-1 text-xs"
                    />
                    <button
                      onClick={() => handleSetPrice(p.code, p.product_id)}
                      className="rounded bg-gray-700 px-2 py-1 text-xs text-white hover:bg-gray-800"
                    >
                      Save
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-6 rounded bg-white p-4 shadow-sm">
        <h2 className="mb-3 font-semibold text-gray-700">API Keys</h2>

        {justGeneratedKey && (
          <div className="mb-4 rounded border border-yellow-300 bg-yellow-50 p-3 text-sm">
            <p className="mb-1 font-medium text-yellow-800">Save this key now — it will not be shown again:</p>
            <code className="block break-all rounded bg-white p-2 text-xs">{justGeneratedKey}</code>
            <button
              onClick={() => setJustGeneratedKey(null)}
              className="mt-2 text-xs text-yellow-700 underline"
            >
              Dismiss
            </button>
          </div>
        )}

        <table className="mb-4 w-full text-left text-sm">
          <thead>
            <tr className="border-b text-gray-500">
              <th className="py-2">Prefix</th>
              <th className="py-2">Label</th>
              <th className="py-2">Mode</th>
              <th className="py-2">Status</th>
              <th className="py-2">Last Used</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {apiKeys.map((k) => (
              <tr key={k.id} className="border-b">
                <td className="py-2 font-mono text-xs">{k.keyPrefix}••••</td>
                <td className="py-2">{k.label ?? '—'}</td>
                <td className="py-2 uppercase">{k.mode}</td>
                <td className="py-2 capitalize">{k.status}</td>
                <td className="py-2 text-gray-500">{k.lastUsedAt ? new Date(k.lastUsedAt).toLocaleString() : 'Never'}</td>
                <td className="py-2">
                  {k.status === 'active' && (
                    <button
                      onClick={() => handleRevokeKey(k.id)}
                      className="rounded bg-red-600 px-2 py-1 text-xs text-white hover:bg-red-700"
                    >
                      Revoke
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {apiKeys.length === 0 && <p className="mb-4 text-center text-gray-400">No API keys generated yet</p>}

        <form onSubmit={handleGenerateKey} className="flex items-end gap-3 border-t pt-4">
          <div>
            <label className="mb-1 block text-xs text-gray-500">Label (optional)</label>
            <input
              value={newKeyLabel}
              onChange={(e) => setNewKeyLabel(e.target.value)}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
              placeholder="e.g. Production key"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Mode</label>
            <select
              value={newKeyMode}
              onChange={(e) => setNewKeyMode(e.target.value as 'live' | 'test')}
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            >
              <option value="live">Live</option>
              <option value="test">Test</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={generatingKey}
            className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {generatingKey ? 'Generating...' : 'Generate New Key'}
          </button>
        </form>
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