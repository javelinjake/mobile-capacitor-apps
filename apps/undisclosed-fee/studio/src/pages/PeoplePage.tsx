import { EmptyState } from '@ld/ui'
import { Link, useParams } from 'react-router'
import { PeopleSearch } from '@/features/people/PeopleSearch'
import { PersonEditor } from '@/features/people/PersonEditor'

export function PeoplePage() {
  const { id } = useParams()
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(16rem,22rem)_minmax(0,1fr)]">
      <aside className="flex flex-col gap-4 lg:sticky lg:top-16 lg:h-[calc(100dvh-5.5rem)] lg:overflow-hidden">
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold">People</h1>
          <Link to="/people/new" className="btn btn-primary btn-sm">Add a person</Link>
        </div>
        <PeopleSearch selected={id} linkTo={to => `/people/${encodeURIComponent(to)}`} />
      </aside>
      <section aria-label="The person" className="min-w-0">
        {id ? <PersonEditor key={id} id={id} /> : <EmptyState title="Find someone" body="Search by name or alias to fix a name, add another name players might type, or set fame by hand." />}
      </section>
    </div>
  )
}
