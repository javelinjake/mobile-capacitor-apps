import type { Decision, MatchState } from './queries'
import { ConfirmDialog, EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { useState } from 'react'
import { useJob, useStartJob } from '@/hooks/useJob'
import { useShortcut } from '@/hooks/useShortcut'
import { MatchCard } from './MatchCard'
import { PAGE, useAcceptLikely, useDecide, useMatches } from './queries'

/**
 * The possible duplicates, a page at a time. J and K move between people; S says the likely (or only) record is the
 * same person; N says none of them is. Decisions wait until "Join them up" runs a rebuild.
 */
export function MatchQueue() {
  const [state, setState] = useState<MatchState>('waiting')
  const [offset, setOffset] = useState(0)
  const [active, setActive] = useState(0)
  const [confirm, setConfirm] = useState<'likely' | 'apply' | null>(null)
  const matches = useMatches(state, offset)
  const decided = useMatches('decided', 0)
  const decide = useDecide()
  const likely = useAcceptLikely()
  const job = useJob()
  const start = useStartJob()
  const groups = matches.data?.groups ?? []
  const current = groups[Math.min(active, groups.length - 1)]

  const send = (candidate: string, decisions: Decision[]) => decide.mutate({ candidate, decisions })
  const show = (next: MatchState) => {
    setState(next)
    setOffset(0)
    setActive(0)
  }
  const page = (next: number) => {
    setOffset(next)
    setActive(0)
  }
  const move = (by: number) => {
    const next = Math.max(0, Math.min(groups.length - 1, active + by))
    setActive(next)
    document.querySelectorAll('[data-match]')[next]?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }
  useShortcut('j', () => move(1))
  useShortcut('k', () => move(-1))
  useShortcut('s', () => {
    const open = current?.namesakes.filter(n => !n.applied) ?? []
    const pick = open.filter(n => n.likely).length === 1 ? open.find(n => n.likely) : open.length === 1 ? open[0] : undefined
    if (current && pick)
      send(current.candidate.id, open.map(n => ({ source: n.source, externalId: n.externalId, status: n === pick ? 'same' : 'different' })))
  }, { enabled: !decide.isPending })
  useShortcut('n', () => {
    if (current)
      send(current.candidate.id, current.namesakes.filter(n => !n.applied).map(n => ({ source: n.source, externalId: n.externalId, status: 'different' })))
  }, { enabled: !decide.isPending })

  const running = job.data?.status === 'running'
  const waitingLikely = state === 'waiting' ? groups.filter(g => g.namesakes.some(n => n.likely && n.status === 'pending')).length : 0
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div role="tablist" className="tabs tabs-box tabs-sm">
          <button type="button" role="tab" aria-selected={state === 'waiting'} className={`tab ${state === 'waiting' ? 'tab-active' : ''}`} onClick={() => show('waiting')}>Waiting</button>
          <button type="button" role="tab" aria-selected={state === 'decided'} className={`tab ${state === 'decided' ? 'tab-active' : ''}`} onClick={() => show('decided')}>
            {`Decided, not joined up (${decided.data?.total ?? 0})`}
          </button>
        </div>
        <span className="text-sm text-base-content/60">J / K move · S same · N none of these</span>
        <div className="ml-auto flex gap-2">
          {state === 'waiting'
            ? <button type="button" className="btn btn-sm" disabled={likely.isPending || waitingLikely === 0} onClick={() => setConfirm('likely')}>Accept every likely one</button>
            : null}
          <button type="button" className="btn btn-primary btn-sm" disabled={running || start.isPending || (decided.data?.total ?? 0) === 0} onClick={() => setConfirm('apply')}>
            Join them up
          </button>
        </div>
      </div>

      {matches.isPending
        ? <LoadingState message="Finding possible duplicates..." inline />
        : matches.isError
          ? <ErrorState title="Could not read the duplicates" body={matches.error.message} />
          : groups.length === 0
            ? <EmptyState title={state === 'waiting' ? 'No possible duplicates waiting' : 'Nothing waiting to be joined up'} body={state === 'waiting' ? 'Every record has been matched or decided.' : 'Decide some on the Waiting tab first.'} />
            : (
                <>
                  <div className="text-sm text-base-content/60">{`${offset + 1}–${Math.min(matches.data.total, offset + PAGE)} of ${matches.data.total} people`}</div>
                  <div className={`flex flex-col gap-3 ${matches.isPlaceholderData ? 'opacity-60' : ''}`}>
                    {groups.map((group, i) => (
                      <div key={group.candidate.id} data-match onFocusCapture={() => setActive(i)} onMouseDown={() => setActive(i)}>
                        <MatchCard group={group} active={i === active} busy={decide.isPending} onDecide={decisions => send(group.candidate.id, decisions)} />
                      </div>
                    ))}
                  </div>
                  {matches.data.total > PAGE
                    ? (
                        <div className="join self-center">
                          <button type="button" className="btn join-item btn-sm" disabled={offset === 0} onClick={() => page(offset - PAGE)}>Previous</button>
                          <button type="button" className="btn join-item btn-sm" disabled={offset + PAGE >= matches.data.total} onClick={() => page(offset + PAGE)}>Next</button>
                        </div>
                      )
                    : null}
                </>
              )}

      <ConfirmDialog
        open={confirm === 'likely'}
        title="Accept every likely one?"
        body="Marks a record as the same person when it has the same name and Wikipedia articles to back it (or is far better known than the others), or, for one of the game's own people, when the game's fame agrees with the data's. The rest are marked as someone else, and anything less clear is left for you. Every one can be undone, one at a time, until they are joined up."
        confirmLabel="Accept them"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null)
          likely.mutate()
        }}
      />
      <ConfirmDialog
        open={confirm === 'apply'}
        title="Join them up now?"
        body="This matches every record again using your decisions, then rebuilds the questions. It takes about a minute, and nothing can be changed while it runs. Questions you have decided stay as they are. Once joined, a decision cannot be undone here."
        confirmLabel="Join them up"
        onCancel={() => setConfirm(null)}
        onConfirm={() => {
          setConfirm(null)
          start.mutate('apply')
        }}
      />
    </div>
  )
}
