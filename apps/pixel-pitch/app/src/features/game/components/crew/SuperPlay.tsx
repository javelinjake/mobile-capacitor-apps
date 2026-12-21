import type { AnyTaps, GameResponse, SuperGoResult } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { crewApi } from '../../api/crew-api'
import { CABINETS } from '../../lib/cabinets'
import { goWords } from '../../lib/crew-words'
import { useGameAction } from '../../mutations/use-game-action'
import { crewKeys, useCrewSuper } from '../../queries/use-crew'
import { cabinetGame } from '../cabinet-games'
import { PlayTuning } from '../PlayTuning'

/**
 * A member's one arcade go of the week, in the Super Computer's game: started, played and scored by the server like
 * any arcade play, and kept for Saturday, when it is added to their game's points. One a week; it pays nothing now.
 */
export function SuperPlay({ game }: { game: GameResponse }) {
  const toast = useToast()
  const client = useQueryClient()
  const view = useCrewSuper(true)
  const start = useGameAction(() => crewApi.startSuperGo())
  const finish = useGameAction((taps: AnyTaps) => crewApi.finishSuperGo(taps))
  const [result, setResult] = useState<(SuperGoResult & { counted: boolean }) | null>(null)
  const ticket = game.club.state.ticket?.kind === 'super' ? game.club.state.ticket : null
  const week = view.data?.current
  const cabinet = CABINETS.find(entry => entry.cabinet === (ticket?.cabinet ?? week?.cabinet))
  const onError = (error: unknown) => toast.push(formatError(error), 'error')

  if (result) {
    return (
      <section className="flex flex-col items-center gap-3 bg-base-100 p-4 text-center shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Your go">
        <span className="pp-label">Your go</span>
        <span className="font-display text-2xl tabular-nums">{`${result.score} of ${result.max}`}</span>
        <span>{result.counted ? 'Kept for Saturday: it adds to your game\'s points against the Super Computer.' : result.go.held ? goWords(result.go) : 'This week\'s game has already been played, so this go does not count.'}</span>
        <Link to="/league?view=crew" className="btn btn-primary min-h-12 w-full">Back to the crew</Link>
      </section>
    )
  }

  if (ticket?.cabinet) {
    const Game = cabinetGame(ticket.cabinet)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-accent">{`Super Computer go: ${cabinet?.name ?? ticket.cabinet}`}</h2>
        {finish.isPending ? <span className="text-muted">Checking your play…</span> : null}
        <PlayTuning ticket={ticket}>
          <Game
            key={ticket.id}
            seed={ticket.seed}
            onFinish={taps => finish.mutate(taps, {
              onSuccess: (response) => {
                telemetry.track('super_go_finished', { cabinet: response.cabinet, score: response.score, counted: response.counted })
                setResult(response)
                void client.invalidateQueries({ queryKey: crewKeys.super() })
              },
              onError,
            })}
          />
        </PlayTuning>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Your go">
      <h2 className="text-accent">{`Your go: ${cabinet?.name ?? 'the arcade game'}`}</h2>
      <span>One go a week, on the same pattern for everyone. Your score's share of the top score adds to your points on Saturday. Once it starts it is your go, so play it straight through.</span>
      {cabinet ? <span className="text-sm text-muted">{cabinet.how}</span> : null}
      {week && !week.canGo
        ? <span className="text-muted">{week.myGo ? `You have had your go: ${goWords(week.myGo)}` : 'There is no go for you this week.'}</span>
        : (
            <button type="button" className="btn btn-accent min-h-12 font-display text-xs" disabled={start.isPending || !week} onClick={() => start.mutate(undefined, { onError })}>
              Start your go
            </button>
          )}
      <Link to="/league?view=crew" className="btn btn-ghost min-h-11">Back to the crew</Link>
    </section>
  )
}
