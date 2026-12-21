import type { GameResponse, KeeperTap, ShootoutResult } from '@ld/pixel-pitch-core'
import { cupView, shootoutConfig } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useMemo, useState } from 'react'
import { Link } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../../api/game-api'
import { useGameAction } from '../../mutations/use-game-action'
import { useGameConfig } from '../../queries/use-game'
import { PlayConfigContext } from '../../queries/use-play-config'
import { KeeperGame } from '../KeeperGame'
import { PenaltyGame } from '../PenaltyGame'
import { RewardText } from '../RewardText'
import { StartCountdown } from '../StartCountdown'

const BACK = '/league?tab=cups'

/**
 * A cup tie's shoot-out: five penalties, then five shots to save, in one go. The server replays both from the taps
 * and settles the tie; still level after both, the stronger side goes through. Started, it is the player's one go:
 * left, it is settled on ratings.
 */
export function CupShootout({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const toast = useToast()
  const start = useGameAction(() => gameApi.startShootout())
  const finish = useGameAction((taps: { penalties: number[], saves: Array<KeeperTap | null> }) => gameApi.finishShootout(taps))
  const [penalties, setPenalties] = useState<number[] | null>(null)
  const [result, setResult] = useState<ShootoutResult | null>(null)
  const { state } = game.club
  const ticket = state.ticket?.kind === 'shootout' ? state.ticket : null
  const tuned = useMemo(() => (ticket ? shootoutConfig(config, ticket) : null), [config, ticket])
  const today = cupView(state, game.now, config).today
  const onError = (error: unknown) => toast.push(formatError(error), 'error')

  if (result) {
    const won = result.tie.result === 'win'
    return (
      <section className={`flex flex-col items-center gap-3 bg-base-100 p-4 text-center shadow-[inset_0_0_0_3px_var(--color-${won ? 'success' : 'error'})]`} aria-label="Shoot-out result">
        <span className="pp-label">Shoot-out</span>
        <span className="font-display text-2xl tabular-nums">{`${result.for}–${result.against}`}</span>
        <span>{`${won ? 'Through' : 'Out'}${result.onRatings ? ': still level, so it went to the stronger side.' : '.'}`}</span>
        {result.rewards.length > 0 ? <span className="flex flex-wrap justify-center gap-2">{result.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span> : null}
        <Link to={BACK} className="btn btn-primary min-h-12 w-full">Back to the cup</Link>
      </section>
    )
  }

  if (ticket && tuned) {
    return (
      <div className="flex flex-col gap-3">
        <h2 className="text-accent">{penalties ? 'Now save five' : 'Take five penalties'}</h2>
        {finish.isPending ? <span className="text-muted">Checking the shoot-out…</span> : null}
        <PlayConfigContext value={tuned}>
          {penalties
            ? (
                <StartCountdown hint="Tap the ball before it crosses the line. Tap before it is struck and you have dived too early.">
                  <KeeperGame
                    key={`${ticket.id}-saves`}
                    seed={ticket.seed}
                    onFinish={saves => finish.mutate({ penalties, saves }, {
                      onError,
                      onSuccess: (response) => {
                        telemetry.track('cup_shootout_finished', { for: response.for, against: response.against, won: response.tie.result === 'win' })
                        setResult(response)
                      },
                    })}
                  />
                </StartCountdown>
              )
            : <PenaltyGame key={`${ticket.id}-pens`} seed={ticket.seed} onFinish={setPenalties} />}
        </PlayConfigContext>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_3px_var(--color-accent)]" aria-label="Shoot-out">
      <h2 className="text-accent">Penalties</h2>
      {today?.shootout && !today.shootout.started
        ? (
            <>
              <span>{`Level at ${today.shootout.goalsFor}–${today.shootout.goalsAgainst} with ${today.opponent.name}. Take five penalties, then face five. Once it starts it is your go, so play it straight through.`}</span>
              <button type="button" className="btn btn-accent min-h-12 font-display text-xs" disabled={start.isPending} onClick={() => start.mutate(undefined, { onError })}>
                Start the shoot-out
              </button>
            </>
          )
        : <span className="text-muted">{today?.shootout ? 'You started this shoot-out and left it, so it is settled on ratings.' : 'There is no shoot-out to take.'}</span>}
      <Link to={BACK} className="btn btn-ghost min-h-11">Back to the cup</Link>
    </section>
  )
}
