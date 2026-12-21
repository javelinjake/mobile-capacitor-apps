import { PageHeader } from '@/components/PageHeader'
import { HistoryList } from '@/features/activity/HistoryList'

export function HistoryPage() {
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="History">Every change made in Studio. Undo puts back exactly what a change replaced.</PageHeader>
      <HistoryList />
    </div>
  )
}
