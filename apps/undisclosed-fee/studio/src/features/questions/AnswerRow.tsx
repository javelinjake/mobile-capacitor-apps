import type { Change } from './queries'
import type { QuestionView } from '@/lib/api'
import { useState } from 'react'
import { fee, percent, words } from '@/lib/format'

type Answer = QuestionView['answers'][number]

function years(start: number | null, end: number | null) {
  if (!start && !end)
    return ''
  return ` ${start ?? '?'}–${end ?? ''}`
}

/** Why the answer is right: its spells at the clubs the question names, the list it is on, who says so. */
function Why({ answer }: { answer: Answer }) {
  const sources = [...new Set(answer.spells.flatMap(s => s.sources.map(x => x.source)))]
  return (
    <div className="flex flex-col gap-0.5 text-xs text-base-content/70">
      {answer.spells.slice(0, 4).map(spell => (
        <span key={spell.factId}>
          {words(spell.relation)}
          {' '}
          <span className="text-base-content">{spell.object}</span>
          {years(spell.start, spell.end)}
          {spell.appearances !== null ? ` · ${spell.appearances} apps` : ''}
          {spell.loan ? ' · loan' : ''}
          {spell.sources.filter(s => s.url).slice(0, 1).map(s => (
            <a key={s.url} className="link link-hover ml-1" href={s.url!} target="_blank" rel="noreferrer">source</a>
          ))}
        </span>
      ))}
      {answer.spells.length > 4 ? <span>{`and ${answer.spells.length - 4} more`}</span> : null}
      {answer.list
        ? (
            <span>
              {'On the list '}
              <a className="link link-hover" href={answer.list.url} target="_blank" rel="noreferrer">{answer.list.title}</a>
              {answer.list.checked ? '' : ' (not checked)'}
            </span>
          )
        : null}
      {answer.manual ? <span className="text-info">Added by hand</span> : null}
      {sources.length > 0 ? <span>{`Backed by ${answer.backedBy.join(', ') || sources.join(', ')}${answer.verified ? '' : ' (one source)'}`}</span> : null}
    </div>
  )
}

export function AnswerRow({ answer, change, busy, locked }: { answer: Answer, change: (c: Change) => void, busy: boolean, locked: boolean }) {
  const [pinning, setPinning] = useState<string | null>(null)
  const [removing, setRemoving] = useState<string | null>(null)
  const path = `/answers/${encodeURIComponent(answer.entityId)}`
  const pinned = answer.shareSource === 'manual'

  const savePin = () => {
    const value = Number(pinning)
    if (pinning === null || !Number.isFinite(value) || value <= 0 || value >= 100)
      return
    change({ method: 'PATCH', path, body: { share: Math.round(value * 100) / 10_000 }, done: `${answer.name}: share set` })
    setPinning(null)
  }

  return (
    <tr className="align-top">
      <td className="min-w-40">
        <div className="font-medium">
          {answer.name}
          {answer.manual ? <span className="badge badge-info badge-xs ml-1.5">added</span> : null}
        </div>
        {answer.note ? <div className="mt-0.5 text-xs text-base-content/70">{answer.note}</div> : null}
      </td>
      <td className="text-right tabular-nums">{answer.fame === null ? <span className="text-error">none</span> : Math.round(answer.fame)}</td>
      <td>
        <div className="join" role="group" aria-label={`How strongly ${answer.name} belongs`}>
          {[1, 2, 3, 4, 5].map(n => (
            <button
              key={n}
              type="button"
              className={`btn join-item btn-xs w-6 px-0 ${answer.relevance === n ? 'btn-primary' : 'btn-ghost border-base-300'}`}
              aria-pressed={answer.relevance === n}
              disabled={busy || locked}
              onClick={() => change({ method: 'PATCH', path, body: { relevance: n } })}
            >
              {n}
            </button>
          ))}
        </div>
      </td>
      <td className="whitespace-nowrap text-right tabular-nums">
        {pinning !== null
          ? (
              <form
                className="flex items-center justify-end gap-1"
                onSubmit={(event) => {
                  event.preventDefault()
                  savePin()
                }}
              >
                <input
                  className="input input-xs w-16 text-right"
                  aria-label={`Share for ${answer.name}, in percent`}
                  inputMode="decimal"
                  autoFocus
                  value={pinning}
                  onChange={event => setPinning(event.target.value)}
                  onKeyDown={event => event.key === 'Escape' && setPinning(null)}
                />
                %
                <button type="submit" className="btn btn-primary btn-xs">Set</button>
              </form>
            )
          : (
              <button
                type="button"
                className="btn btn-ghost btn-xs tabular-nums"
                title={pinned ? 'Set by hand. Click to change.' : 'Worked out from fame and relevance. Click to set it by hand.'}
                disabled={busy || locked}
                onClick={() => setPinning(answer.share === null ? '' : String(+(answer.share * 100).toFixed(2)))}
              >
                {percent(answer.share, 2)}
                {pinned ? <span aria-label="set by hand" title="Set by hand">📌</span> : null}
              </button>
            )}
        {pinned && pinning === null
          ? <button type="button" className="btn btn-ghost btn-xs" disabled={busy || locked} onClick={() => change({ method: 'PATCH', path, body: { share: null }, done: `${answer.name}: share worked out again` })}>Unpin</button>
          : null}
      </td>
      <td className="text-right tabular-nums">{answer.share === null ? '-' : fee(answer.fee)}</td>
      <td className="min-w-56"><Why answer={answer} /></td>
      <td className="text-right">
        {removing !== null
          ? (
              <form
                className="flex flex-col items-end gap-1"
                onSubmit={(event) => {
                  event.preventDefault()
                  change({ method: 'DELETE', path, body: { reason: removing.trim() || undefined }, done: `Removed ${answer.name}` })
                  setRemoving(null)
                }}
              >
                <input className="input input-xs w-44" placeholder="Why? (optional)" aria-label={`Why ${answer.name} is wrong`} autoFocus value={removing} onChange={event => setRemoving(event.target.value)} onKeyDown={event => event.key === 'Escape' && setRemoving(null)} />
                <div className="flex gap-1">
                  <button type="button" className="btn btn-ghost btn-xs" onClick={() => setRemoving(null)}>Keep</button>
                  <button type="submit" className="btn btn-error btn-xs">Remove</button>
                </div>
              </form>
            )
          : <button type="button" className="btn btn-ghost btn-xs text-error" disabled={busy || locked} onClick={() => setRemoving('')} aria-label={`Remove ${answer.name}`}>Remove</button>}
      </td>
    </tr>
  )
}
