import type { Change } from './queries'
import type { QuestionView } from '@/lib/api'
import { useState } from 'react'
import { Kbd } from '@/components/Kbd'
import { useShortcut } from '@/hooks/useShortcut'

/**
 * Approve, reject or retire, at the foot of the question. A approves and R rejects (asking why); after either, the
 * next question in the list opens, so a queue can be worked through from the keyboard.
 */
export function DecisionBar({ view, change, busy, locked, onDecided }: {
  view: QuestionView
  change: (c: Change, after?: () => void) => void
  busy: boolean
  locked: boolean
  onDecided?: () => void
}) {
  const [reason, setReason] = useState<string | null>(null)
  const { status, templateId } = view.question
  const decide = (decision: 'approved' | 'rejected' | 'retired', why?: string) =>
    change({ method: 'POST', path: '/decision', body: { decision, reason: why }, done: { approved: 'Approved', rejected: 'Rejected', retired: 'Retired' }[decision] }, onDecided)

  const can = !busy && !locked && reason === null
  useShortcut('a', () => decide('approved'), { enabled: can && view.answers.length > 0 })
  useShortcut('r', () => setReason(''), { enabled: can })

  if (locked) {
    return (
      <div className="rounded-box border border-base-300 bg-base-200 px-4 py-3 text-sm text-base-content/70">
        {status === 'used' ? 'This question has been played. It cannot change.' : 'This question is on a matchday. Take it off the matchday to change it.'}
      </div>
    )
  }
  if (reason !== null) {
    return (
      <form
        className="flex flex-wrap items-center gap-2 rounded-box border border-error/50 bg-base-200 px-4 py-3"
        onSubmit={(event) => {
          event.preventDefault()
          decide('rejected', reason.trim() || undefined)
          setReason(null)
        }}
      >
        <label htmlFor="reject-reason" className="text-sm font-medium">Why reject it?</label>
        <input id="reject-reason" className="input input-sm min-w-64 flex-1" placeholder="Too easy, wrong answers, dull... (optional)" autoFocus value={reason} onChange={event => setReason(event.target.value)} onKeyDown={event => event.key === 'Escape' && setReason(null)} />
        <button type="button" className="btn btn-ghost btn-sm" onClick={() => setReason(null)}>Cancel</button>
        <button type="submit" className="btn btn-error btn-sm">Reject</button>
      </form>
    )
  }
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-box border border-base-300 bg-base-200 px-4 py-3">
      <button type="button" className="btn btn-primary btn-sm" disabled={busy || view.answers.length === 0} onClick={() => decide('approved')} title={view.answers.length === 0 ? 'Add an answer first' : undefined}>
        {status === 'approved' ? 'Approved' : 'Approve'}
        <Kbd>A</Kbd>
      </button>
      <button type="button" className="btn btn-sm" disabled={busy} onClick={() => setReason('')}>
        Reject
        <Kbd>R</Kbd>
      </button>
      <button type="button" className="btn btn-ghost btn-sm" disabled={busy || status === 'retired'} onClick={() => decide('retired')} title="Never use it, and never make it again">Retire</button>
      {templateId !== 'manual'
        ? <button type="button" className="btn btn-ghost btn-sm ml-auto" disabled={busy} onClick={() => change({ method: 'POST', path: '/refresh', done: 'Refreshed from the data' })} title="Bring in answers the data now gives, keeping everything you changed">Refresh from the data</button>
        : null}
      {busy ? <span className="loading loading-spinner loading-xs" aria-label="Saving" /> : null}
    </div>
  )
}
