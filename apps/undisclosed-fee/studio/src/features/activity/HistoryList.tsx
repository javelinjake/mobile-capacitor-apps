import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { Link } from 'react-router'
import { when } from '@/lib/format'
import { useHistory, useUndo } from './queries'

const LINK: Record<string, (target: string) => string> = {
  question: target => `/questions/${encodeURIComponent(target)}`,
  person: target => `/people/${encodeURIComponent(target)}`,
  match: target => `/people/${encodeURIComponent(target)}`,
  list: target => `/lists/${encodeURIComponent(target)}`,
  matchday: () => '/matchdays',
}

/** Every change made in Studio, newest first. Each thing's latest change can be undone. */
export function HistoryList() {
  const history = useHistory(200)
  const undo = useUndo()
  if (history.isPending)
    return <LoadingState message="Reading the history..." inline />
  if (history.isError)
    return <ErrorState title="Could not read the history" body={history.error.message} />
  if (history.data.length === 0)
    return <EmptyState title="No changes yet" body="Everything you change in Studio is listed here, and can be undone." />
  const latest = new Set<string>()
  return (
    <table className="table table-sm">
      <thead>
        <tr>
          <th>When</th>
          <th>What</th>
          <th>Change</th>
          <th className="sr-only">Undo</th>
        </tr>
      </thead>
      <tbody>
        {history.data.map((entry) => {
          const key = `${entry.kind}:${entry.target}`
          const canUndo = !entry.undone && !latest.has(key)
          if (!entry.undone)
            latest.add(key)
          const link = LINK[entry.kind]?.(entry.target)
          return (
            <tr key={entry.id} className={entry.undone ? 'opacity-45' : ''}>
              <td className="whitespace-nowrap text-base-content/70">{when(entry.at)}</td>
              <td className="max-w-xs truncate">{link ? <Link className="link link-hover" to={link}>{entry.target}</Link> : entry.target}</td>
              <td>
                {entry.summary}
                {entry.undone ? <span className="badge badge-ghost badge-sm ml-2">undone</span> : null}
              </td>
              <td className="text-right">
                {canUndo ? <button type="button" className="btn btn-ghost btn-xs" disabled={undo.isPending} onClick={() => undo.mutate(entry.id)}>Undo</button> : null}
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
