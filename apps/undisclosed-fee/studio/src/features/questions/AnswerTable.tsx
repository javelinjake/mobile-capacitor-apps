import type { Change } from './queries'
import type { QuestionView } from '@/lib/api'
import { EntityPicker } from '@/components/EntityPicker'
import { useSport } from '@/hooks/useSport'
import { percent } from '@/lib/format'
import { AnswerRow } from './AnswerRow'

/** The answers, best-shared first, with the person search for adding one and the answers taken out. */
export function AnswerTable({ view, change, busy, locked }: { view: QuestionView, change: (c: Change) => void, busy: boolean, locked: boolean }) {
  const answers = [...view.answers].sort((a, b) => (b.share ?? 0) - (a.share ?? 0) || (b.fame ?? 0) - (a.fame ?? 0))
  const sport = useSport()
  const kind = sport.kinds.find(k => k.id === view.question.answerKind)?.entity ?? view.question.answerKind
  return (
    <section aria-labelledby="answers-heading" className="flex flex-col gap-3">
      <div className="flex items-baseline gap-3">
        <h2 id="answers-heading" className="text-lg font-semibold">
          {answers.length}
          {' answers'}
        </h2>
        <span className="text-sm text-base-content/60">
          {`Shares add up to ${percent(view.totalShare)}: that many players are expected to answer rightly.`}
        </span>
      </div>

      {!locked
        ? (
            <div className="max-w-xl">
              <EntityPicker
                id="add-answer"
                label="Add an answer"
                kind={kind}
                exclude={answers.map(a => a.entityId)}
                placeholder="Type a name: Crouch, Peter Crouch..."
                onPick={hit => change({ method: 'POST', path: '/answers', body: { entityId: hit.id }, done: `Added ${hit.name}` })}
              />
            </div>
          )
        : null}

      {answers.length === 0
        ? <p className="rounded-box border border-dashed border-base-300 p-6 text-center text-base-content/60">No answers yet. Add the first one above.</p>
        : (
            <div className="overflow-x-auto rounded-box border border-base-300">
              <table className="table table-sm">
                <thead>
                  <tr>
                    <th>Answer</th>
                    <th className="text-right">Fame</th>
                    <th title="How strongly the answer belongs, 1 to 5: the share follows it">Relevance</th>
                    <th className="text-right">Share</th>
                    <th className="text-right">Fee</th>
                    <th>Why it is right</th>
                    <th className="sr-only">Remove</th>
                  </tr>
                </thead>
                <tbody>
                  {answers.map(answer => <AnswerRow key={answer.entityId} answer={answer} change={change} busy={busy} locked={locked} />)}
                </tbody>
              </table>
            </div>
          )}

      {view.excluded.length > 0
        ? (
            <details className="rounded-box border border-base-300 px-3 py-2 text-sm">
              <summary className="cursor-pointer">{`${view.excluded.length} taken out by hand`}</summary>
              <ul className="mt-2 flex flex-col gap-1">
                {view.excluded.map(x => (
                  <li key={x.entityId} className="flex items-center gap-2">
                    <span className="font-medium">{x.name}</span>
                    {x.reason ? <span className="text-base-content/60">{x.reason}</span> : null}
                    {!locked
                      ? <button type="button" className="btn btn-ghost btn-xs ml-auto" disabled={busy} onClick={() => change({ method: 'POST', path: `/exclusions/${encodeURIComponent(x.entityId)}/restore`, done: `Put ${x.name} back` })}>Put back</button>
                      : null}
                  </li>
                ))}
              </ul>
            </details>
          )
        : null}
    </section>
  )
}
