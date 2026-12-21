import type { QuestionView } from '@/lib/api'
import { when } from '@/lib/format'

/** What has been done to this question, newest first. The latest change can be undone from the top bar. */
export function QuestionHistory({ view }: { view: QuestionView }) {
  if (view.history.length === 0)
    return null
  return (
    <details className="rounded-box border border-base-300 px-3 py-2 text-sm">
      <summary className="cursor-pointer">{`History (${view.history.length})`}</summary>
      <ul className="mt-2 flex flex-col gap-1">
        {view.history.map(entry => (
          <li key={entry.id} className={`flex gap-3 ${entry.undone ? 'opacity-45' : ''}`}>
            <span className="w-28 shrink-0 text-base-content/60">{when(entry.at)}</span>
            <span>{entry.summary}</span>
            {entry.undone ? <span className="badge badge-ghost badge-xs">undone</span> : null}
          </li>
        ))}
      </ul>
    </details>
  )
}
