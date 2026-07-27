import { createFileRoute, Outlet, redirect, Link } from '@tanstack/react-router'
import { useAuthStore } from '../../stores/authStore'
import { useNavigate } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard')({
  beforeLoad: () => {
    const { token } = useAuthStore.getState()
    if (!token) {
      throw redirect({ to: '/login' })
    }
  },
  component: DashboardLayout,
})

function DashboardLayout() {
  const admin = useAuthStore((s) => s.admin)
  const clearAuth = useAuthStore((s) => s.clearAuth)

  const navigate = useNavigate()


  return (
    <div className="flex min-h-screen">
      <aside className="w-56 bg-gray-900 p-4 text-white">
        <h2 className="mb-6 text-lg font-bold">MJ Gateway</h2>
        <nav className="flex flex-col gap-2 text-sm">
          <Link to="/dashboard" className="rounded px-2 py-1 hover:bg-gray-800">
            Overview
          </Link>
          <Link to="/dashboard/clients" className="rounded px-2 py-1 hover:bg-gray-800">
            Clients
          </Link>
          <Link to="/dashboard/topups" className="rounded px-2 py-1 hover:bg-gray-800">
            Top-up Approvals
          </Link>
          <Link to="/dashboard/document-types" className="rounded px-2 py-1 hover:bg-gray-800">
        Document Types
        </Link>
        </nav>
      </aside>

      <div className="flex-1 bg-gray-50">
        <header className="flex items-center justify-between border-b bg-white px-6 py-4">
          <span className="text-sm text-gray-600">{admin?.email}</span>
          <button
            onClick={() => {
                clearAuth()
                navigate({ to: '/login' })
            }}
            className="text-sm text-red-600 hover:underline"
            >
            Log out
            </button>
        </header>
        <main className="p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}