import { PageHeader } from '@/components/PageHeader'
import { MatchQueue } from '@/features/duplicates/MatchQueue'

export function DuplicatesPage() {
  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader title="Possible duplicates">
        Records that share a name with someone already known. Say which is the same person, then join them up.
      </PageHeader>
      <MatchQueue />
    </div>
  )
}
