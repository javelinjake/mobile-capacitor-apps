import { PageHeader } from '@/components/PageHeader'
import { Dashboard } from '@/features/home/Dashboard'

export function HomePage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Home">What is waiting, and what to do next.</PageHeader>
      <Dashboard />
    </div>
  )
}
