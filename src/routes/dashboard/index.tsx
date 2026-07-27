import { createFileRoute } from '@tanstack/react-router'

export const Route = createFileRoute('/dashboard/')({ component: Overview })

function Overview() {
  return <h1 className="text-2xl font-bold">Overview</h1>
}