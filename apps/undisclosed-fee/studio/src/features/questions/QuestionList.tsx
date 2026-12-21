import type { ListFilter } from './queries'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { useShortcut } from '@/hooks/useShortcut'
import { statusTone, words } from '@/lib/format'
import { PAGE, useQuestionList } from './queries'

/**
 * The questions the filter finds, a page at a time. J and K move to the next and previous one; `onRows` tells the page
 * the order, so a decision can move on to the next question by itself.
 */
export function QuestionList({ filter, selected, linkTo, onOffset, onRows, onOpen }: {
  filter: ListFilter
  selected?: string
  linkTo: (id: string) => string
  onOffset: (offset: number | undefined) => void
  onRows: (ids: string[]) => void
  onOpen: (id: string) => void
}) {
  const list = useQuestionList(filter)
  const rows = list.data?.rows
  const selectedRef = useRef<HTMLAnchorElement>(null)

  useEffect(() => {
    if (rows)
      onRows(rows.map(r => r.id))
  }, [rows, onRows])
  useEffect(() => {
    selectedRef.current?.scrollIntoView({ block: 'nearest' })
  }, [selected, rows])

  const step = (by: number) => {
    if (!rows || rows.length === 0)
      return
    const at = rows.findIndex(r => r.id === selected)
    const next = rows[Math.min(rows.length - 1, Math.max(0, at === -1 ? 0 : at + by))]
    if (next)
      onOpen(next.id)
  }
  useShortcut('j', () => step(1))
  useShortcut('k', () => step(-1))

  if (list.isPending)
    return <LoadingState message="Finding questions..." inline />
  if (list.isError)
    return <ErrorState title="Could not list the questions" body={list.error.message} />
  const { total } = list.data
  const offset = filter.offset ?? 0
  if (total === 0)
    return <EmptyState title="No questions match" body="Try another filter, or Everything." />
  return (
    <div className={`flex flex-col ${list.isPlaceholderData ? 'opacity-60' : ''}`}>
      <div className="mb-2 flex items-center justify-between text-xs text-base-content/60">
        <span>
          {offset + 1}
          –
          {Math.min(total, offset + PAGE)}
          {' of '}
          {total}
        </span>
        <span>J / K to move</span>
      </div>
      <ul className="flex flex-col gap-1">
        {list.data.rows.map(row => (
          <li key={row.id}>
            <Link
              ref={row.id === selected ? selectedRef : undefined}
              to={linkTo(row.id)}
              aria-current={row.id === selected ? 'true' : undefined}
              className={`block rounded-field border px-3 py-2 ${row.id === selected ? 'border-primary bg-base-300' : 'border-transparent hover:bg-base-300/60'}`}
            >
              <div className="flex items-start gap-2">
                <span className={`badge badge-xs mt-1 shrink-0 ${statusTone(row.status)}`}>{row.status}</span>
                <span className="font-medium leading-snug">{row.prompt}</span>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 pl-1 text-xs text-base-content/60">
                <span>
                  {row.answers}
                  {' answers'}
                </span>
                {row.top.length > 0 ? <span className="truncate">{row.top.join(', ')}</span> : null}
                {row.decided ? <span className="text-info">decided</span> : null}
                {row.flags.filter(f => f !== 'needs-review').slice(0, 3).map(flag => <span key={flag} className="badge badge-ghost badge-xs">{words(flag.split(':')[0]!)}</span>)}
              </div>
            </Link>
          </li>
        ))}
      </ul>
      {total > PAGE
        ? (
            <div className="join mt-3 self-center">
              <button type="button" className="btn join-item btn-sm" disabled={offset === 0} onClick={() => onOffset(offset - PAGE || undefined)}>Previous</button>
              <button type="button" className="btn join-item btn-sm" disabled={offset + PAGE >= total} onClick={() => onOffset(offset + PAGE)}>Next</button>
            </div>
          )
        : null}
    </div>
  )
}
