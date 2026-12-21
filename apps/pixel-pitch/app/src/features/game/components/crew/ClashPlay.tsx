import type { AnyTaps, ClashGoResult, GameResponse } from '@ld/pixel-pitch-core'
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
import { crewKeys, useCrewClash } from '../../queries/use-crew'
import { cabinetGame } from '../cabinet-games'
import { PlayTuning } from '../PlayTuning'

/**
 * A member's go on a Crew Clash arcade day (Wednesday and Saturday): one play of the day's game, on the pattern both
 * crews share, scored by the server. The crew whose best ten scores add up to more takes the day's bonus.
 */
export function ClashPlay({ game }: { game: GameResponse }) {
  const toast = useToast()
  const client = useQueryClient()
  const view = useCrewClash(true)
  const start = useGameAction(() => crewApi.startClashGo())
  const finish = useGameAction((taps: AnyTaps) => crewApi.finishClashGo(taps))
  const [result, setResult] = useState<(ClashGoResult & { counted: boolean }) | null>(null)
  const ticket = game.club.state.ticket?.kind === 'clash' ? game.club.state.ticket : null
  const arcade = view.data?.current?.arcade ?? null
  const cabinet = CABINETS.find(entry => entry.cabinet === (ticket?.cabinet ?? arcade?.cabinet))
  const onError = (error: unknown) => toast.push(formatError(error), 'error')

  if (result) {
    return (
      <section className="flex flex-col items-center gap-3 bg-base-100 p-4 text-center shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Your go">
        <span className="pp-label">Your go</span>
        <span className="font-display text-2xl tabular-nums">{`${result.score} of ${result.max}`}</span>
        <span>{result.counted ? 'In your crew\'s total for today: the best ten count.' : result.go.held ? goWords(result.go) : 'Today\'s arcade game had closed, so this go does not count.'}</span>
        <Link to="/league?view=crew" className="btn btn-primary min-h-12 w-full">Back to the crew</Link>
      </section>
    )
  }

  if (ticket?.cabinet) {
    const Game = cabinetGame(ticket.cabinet)
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-primary">{`Arcade day: ${cabinet?.name ?? ticket.cabinet}`}</h2>
        {finish.isPending ? <span className="text-muted">Checking your play…</span> : null}
        <PlayTuning ticket={ticket}>
          <Game
            key={ticket.id}
            seed={ticket.seed}
            onFinish={taps => finish.mutate(taps, {
              onSuccess: (response) => {
                telemetry.track('clash_go_finished', { cabinet: response.cabinet, score: response.score, counted: response.counted })
                setResult(response)
                void client.invalidateQueries({ queryKey: crewKeys.clash() })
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
      <h2 className="text-primary">{`Arcade day: ${cabinet?.name ?? 'the arcade game'}`}</h2>
      <span>One go each, on the same pattern for both crews. Your score's share of the top score goes into your crew's best ten. Once it starts it is your go, so play it straight through.</span>
      {cabinet ? <span className="text-sm text-muted">{cabinet.how}</span> : null}
      {!arcade?.canGo
        ? <span className="text-muted">{arcade?.myGo ? `You have had today's go: ${goWords(arcade.myGo)}` : 'There is no arcade go for you now. They are on Wednesday and Saturday, until kick-off.'}</span>
        : (
            <button type="button" className="btn btn-accent min-h-12 font-display text-xs" disabled={start.isPending} onClick={() => start.mutate(undefined, { onError })}>
              Start your go
            </button>
          )}
      <Link to="/league?view=crew" className="btn btn-ghost min-h-11">Back to the crew</Link>
    </section>
  )
}
