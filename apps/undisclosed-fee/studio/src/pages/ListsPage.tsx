import { EmptyState } from '@ld/ui'
import { Link, useParams } from 'react-router'
import { ListEditor } from '@/features/lists/ListEditor'
import { ListsOverview } from '@/features/lists/ListsOverview'

export function ListsPage() {
  const { id } = useParams()
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-16 lg:h-[calc(100dvh-5.5rem)] lg:overflow-hidden">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">Lists</h1>
          <Link to="/lists/new" className="btn btn-primary btn-sm">New list</Link>
        </div>
        <ListsOverview selected={id} />
      </aside>
      <section aria-label="The list" className="min-w-0">
        {id
          ? <ListEditor key={id} id={id} />
          : <EmptyState title="Pick a list" body="Lists that do not load come first, then ones whose first pass found differences. Check each against its source, then mark it checked." />}
      </section>
    </div>
  )
}
