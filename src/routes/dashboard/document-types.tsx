import { createFileRoute } from '@tanstack/react-router'
import { useEffect, useState } from 'react'
import { apiFetch, ApiError } from '../../lib/apiClient'

export const Route = createFileRoute('/dashboard/document-types')({ component: DocumentTypes })

interface DocType {
  id: number
  code: string
  name: string
  isMandatory: boolean
  status: string
}

function DocumentTypes() {
  const [types, setTypes] = useState<DocType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ code: '', name: '', isMandatory: false })
  const [creating, setCreating] = useState(false)

  function load() {
    return apiFetch<{ documentTypes: DocType[] }>('/admin/document-types')
      .then((res) => setTypes(res.documentTypes))
  }

  useEffect(() => {
    load()
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load'))
      .finally(() => setLoading(false))
  }, [])

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    try {
      await apiFetch('/admin/document-types', { method: 'POST', body: form })
      setForm({ code: '', name: '', isMandatory: false })
      setShowForm(false)
      await load()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to create')
    } finally {
      setCreating(false)
    }
  }

  async function toggleMandatory(t: DocType) {
    try {
      await apiFetch(`/admin/document-types/${t.id}`, {
        method: 'PATCH',
        body: { isMandatory: !t.isMandatory },
      })
      await load()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to update')
    }
  }

  async function toggleStatus(t: DocType) {
    const newStatus = t.status === 'active' ? 'inactive' : 'active'
    try {
      await apiFetch(`/admin/document-types/${t.id}`, {
        method: 'PATCH',
        body: { status: newStatus },
      })
      await load()
    } catch (err) {
      alert(err instanceof ApiError ? err.message : 'Failed to update')
    }
  }

  if (loading) return <p className="text-gray-500">Loading...</p>
  if (error) return <p className="text-red-600">{error}</p>

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Document Types</h1>
        <button
          onClick={() => setShowForm(!showForm)}
          className="rounded bg-blue-600 px-3 py-1.5 text-sm text-white hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : '+ New Type'}
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleCreate} className="mb-6 flex items-end gap-3 rounded bg-white p-4 shadow-sm">
          <div>
            <label className="mb-1 block text-xs text-gray-500">Code *</label>
            <input
              required
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="e.g. bank_statement"
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs text-gray-500">Name *</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="e.g. Bank Statement"
              className="rounded border border-gray-300 px-2 py-1 text-sm"
            />
          </div>
          <label className="flex items-center gap-1 text-sm">
            <input
              type="checkbox"
              checked={form.isMandatory}
              onChange={(e) => setForm({ ...form, isMandatory: e.target.checked })}
            />
            Mandatory
          </label>
          <button
            type="submit"
            disabled={creating}
            className="rounded bg-green-600 px-3 py-1.5 text-sm text-white hover:bg-green-700 disabled:opacity-50"
          >
            {creating ? 'Creating...' : 'Create'}
          </button>
        </form>
      )}

      <table className="w-full border-collapse bg-white text-left text-sm shadow-sm">
        <thead>
          <tr className="border-b bg-gray-100">
            <th className="px-4 py-2">Code</th>
            <th className="px-4 py-2">Name</th>
            <th className="px-4 py-2">Mandatory</th>
            <th className="px-4 py-2">Status</th>
            <th className="px-4 py-2">Actions</th>
          </tr>
        </thead>
        <tbody>
          {types.map((t) => (
            <tr key={t.id} className="border-b hover:bg-gray-50">
              <td className="px-4 py-2 font-mono text-xs">{t.code}</td>
              <td className="px-4 py-2">{t.name}</td>
              <td className="px-4 py-2">{t.isMandatory ? 'Yes' : 'No'}</td>
              <td className="px-4 py-2 capitalize">{t.status}</td>
              <td className="px-4 py-2">
                <div className="flex gap-2">
                  <button onClick={() => toggleMandatory(t)} className="text-xs text-blue-600 hover:underline">
                    Toggle Mandatory
                  </button>
                  <button onClick={() => toggleStatus(t)} className="text-xs text-red-600 hover:underline">
                    {t.status === 'active' ? 'Deactivate' : 'Activate'}
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}