import type { ListSummary } from '@/lib/api'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { Link } from 'react-router'
import { statusTone } from '@/lib/format'
import { useLists } from './queries'
import { verdictTone } from './tone'

/** What most needs a look first: lists that do not load, then unchecked ones with differences, then the rest. */
function urgency(list: ListSummary): number {
  if (list.unmatched > 0 || list.problems.length > 0)
    return 0
  if (list.checkedOn)
    return 3
  return list.precheck?.verdict === 'differences' ? 1 : 2
}

/** Every list, with what stops it loading and how its first pass against the source went. */
export function ListsOverview({ selected }: { selected?: string }) {
  const lists = useLists()
  if (lists.isPending)
    return <LoadingState message="Reading the lists..." inline />
  if (lists.isError)
    return <ErrorState title="Could not read the lists" body={lists.error.message} />
  if (lists.data.length === 0)
    return <EmptyState title="No lists yet" body="Make one to ask for the members of a squad, a final or an award." />
  const sorted = [...lists.data].sort((a, b) => urgency(a) - urgency(b) || a.title.localeCompare(b.title))
  return (
    <ul className="flex min-h-0 flex-col gap-1 overflow-y-auto pr-1">
      {sorted.map(list => (
        <li key={list.id}>
          <Link
            to={`/lists/${list.id}`}
            aria-current={list.id === selected ? 'page' : undefined}
            className={`flex flex-col gap-1 rounded-box border px-3 py-2 ${list.id === selected ? 'border-primary bg-base-200' : 'border-base-300 hover:bg-base-200'}`}
          >
            <span className="text-sm font-medium">{list.title}</span>
            <span className="flex flex-wrap items-center gap-1 text-xs text-base-content/70">
              <span>{`${list.members} ${list.memberKind === 'person' ? 'people' : `${list.memberKind}s`}`}</span>
              {list.unmatched > 0 ? <span className="badge badge-error badge-xs">{`${list.unmatched} not matched`}</span> : null}
              {list.problems.length > 0 ? <span className="badge badge-error badge-xs">problems</span> : null}
              {list.checkedOn
                ? <span className="badge badge-success badge-xs">checked</span>
                : <span className={`badge badge-xs ${verdictTone(list.precheck?.verdict)}`}>{list.precheck ? `pre-check: ${list.precheck.verdict}` : 'unchecked'}</span>}
              {list.question ? <span className={`badge badge-xs ${statusTone(list.question.status)}`}>{list.question.status}</span> : null}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  )
}
