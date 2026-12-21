import type { CrewCard, CrewStatus } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { useToast } from '@ld/ui'
import { formatNumber } from '@ld/utils/number/format-number'
import { useState } from 'react'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { dayWords, kickoffWords } from '../../lib/crew-words'
import { useCrewAction, useCrewFinder } from '../../queries/use-crew'
import { CrewCardRow } from './CrewCardRow'
import { CrewForm } from './CrewForm'

/**
 * For a player with no crew: one tap to be put in one, making a crew, an invite code, and the finder (open crews and
 * ones that take requests, closest in strength first). After leaving a crew this week, all of it waits for Monday.
 */
export function CrewJoin({ status }: { status: CrewStatus }) {
  const toast = useToast()
  const [query, setQuery] = useState('')
  const [code, setCode] = useState('')
  const [making, setMaking] = useState(false)
  const tooNew = (status.ageFrom ?? null) !== null
  const waiting = status.joinFrom !== null || tooNew
  const finder = useCrewFinder(query.trim(), !waiting)
  const onError = (error: unknown) => toast.push(formatError(error), 'error')
  const findMe = useCrewAction(() => crewApi.findMe())
  const create = useCrewAction(crewApi.create)
  const join = useCrewAction(crewApi.join)
  const ask = useCrewAction(crewApi.ask)
  const withdraw = useCrewAction(crewApi.withdraw)
  const busy = findMe.isPending || create.isPending || join.isPending || ask.isPending
  const asked = new Set(status.asked.map(crew => crew.id))

  const actionFor = (crew: CrewCard) => {
    if (asked.has(crew.id))
      return <button type="button" className="btn btn-ghost btn-sm min-h-11" disabled={withdraw.isPending} onClick={() => withdraw.mutate(crew.id, { onError })}>Asked · undo</button>
    if (crew.joinMode === 'request')
      return <button type="button" className="btn btn-outline btn-sm min-h-11" disabled={busy} onClick={() => ask.mutate(crew.id, { onError, onSuccess: () => toast.push(`Asked to join ${crew.name}.`, 'success') })}>Ask</button>
    return <button type="button" className="btn btn-primary btn-sm min-h-11" disabled={busy} onClick={() => join.mutate({ crewId: crew.id }, { onError, onSuccess: () => toast.push(`Welcome to ${crew.name}!`, 'success') })}>Join</button>
  }

  if (tooNew && status.joinFrom === null) {
    return (
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Changing crew">
        <h2>Crews soon</h2>
        <span>{`Crews open to a club a day after it is founded: yours from ${kickoffWords(status.ageFrom!)}.`}</span>
        <span className="text-sm text-muted">It keeps crews for players who mean to stay. Play a few matches meanwhile.</span>
      </section>
    )
  }

  if (waiting) {
    return (
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Changing crew">
        <h2>Between crews</h2>
        <span>{`You changed crew this week. You can join or make a crew from ${dayWords(status.joinFrom!)}.`}</span>
        <span className="text-sm text-muted">One change of crew a week keeps the weekly games fair.</span>
      </section>
    )
  }

  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Join a crew">
        <h2>Join a crew</h2>
        <span className="text-muted">Up to 20 players who take on the weekly crew games together. Your club stays your own.</span>
        <button type="button" className="btn btn-primary min-h-12 font-display text-xs" disabled={busy} onClick={() => findMe.mutate(undefined, { onError, onSuccess: next => toast.push(next.crew ? `You're in ${next.crew.crew.name}!` : 'Done', 'success') })}>
          Find me a crew
        </button>
        <span className="text-sm text-muted">Puts you in the open crew closest to your line-up's strength, or starts a new one for others to find.</span>
        <button type="button" className="btn btn-outline min-h-11" disabled={busy} onClick={() => setMaking(true)}>Make a crew</button>
      </section>

      <form
        className="flex gap-2"
        aria-label="Invite code"
        onSubmit={(event) => {
          event.preventDefault()
          if (code.trim())
            join.mutate({ code: code.trim() }, { onError, onSuccess: next => toast.push(`Welcome to ${next.crew?.crew.name ?? 'your crew'}!`, 'success') })
        }}
      >
        <input className="input min-h-11 flex-1 uppercase" placeholder="Invite code" aria-label="Invite code" value={code} maxLength={12} autoComplete="off" onChange={event => setCode(event.target.value)} />
        <button type="submit" className="btn btn-outline min-h-11" disabled={busy || !code.trim()}>Join</button>
      </form>

      {status.asked.length > 0
        ? (
            <section className="flex flex-col gap-1.5" aria-label="Asked to join">
              <span className="pp-label">Waiting for an answer</span>
              {status.asked.map(crew => <CrewCardRow key={crew.id} crew={crew} action={actionFor(crew)} />)}
            </section>
          )
        : null}

      <section className="flex flex-col gap-2" aria-label="Crews">
        <div className="flex items-baseline justify-between">
          <span className="pp-label">Crews to join</span>
          {finder.data ? <span className="text-sm text-muted tabular-nums">{`Your line-up: ${formatNumber(finder.data.score, { decimals: 1 })}`}</span> : null}
        </div>
        <input className="input min-h-11 w-full" type="search" placeholder="Search by name" aria-label="Search crews by name" value={query} onChange={event => setQuery(event.target.value)} />
        {finder.isPending
          ? <span className="py-3 text-center text-muted">Looking for crews…</span>
          : finder.isError
            ? <span className="py-3 text-center text-muted">Could not load crews. Check your connection.</span>
            : finder.data.crews.filter(crew => !asked.has(crew.id)).length === 0
              ? <span className="py-3 text-center text-muted">{query ? 'No crew by that name has room.' : 'No crew has room yet. Make one, or let us find you one.'}</span>
              : (
                  <ul className="flex flex-col gap-1.5">
                    {finder.data.crews.filter(crew => !asked.has(crew.id)).map(crew => <li key={crew.id}><CrewCardRow crew={crew} action={actionFor(crew)} /></li>)}
                  </ul>
                )}
      </section>

      <BottomSheet open={making} title="Make a crew" onClose={() => setMaking(false)}>
        {making
          ? (
              <CrewForm
                submitLabel="Make the crew"
                busy={create.isPending}
                onSubmit={values => create.mutate(values, {
                  onError,
                  onSuccess: () => {
                    setMaking(false)
                    toast.push(`${values.name.trim()} is made. Share the invite code to bring players in.`, 'success')
                  },
                })}
              />
            )
          : null}
      </BottomSheet>
    </div>
  )
}
