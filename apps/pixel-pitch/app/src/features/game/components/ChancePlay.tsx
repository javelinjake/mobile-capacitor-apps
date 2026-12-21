import type { AnyTaps, Chance, ChanceResult, GameResponse } from '@ld/pixel-pitch-core'
import { CHANCE_CABINET, leagueName } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { useEffect, useRef, useState } from 'react'
import { buzz } from '@/lib/haptics/haptics'
import { play } from '@/lib/sound/sound'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { CHANCE_NAME, chanceHow, chanceMissLine } from '../lib/chances'
import { promotionWords } from '../lib/league-names'
import { reportPromotion } from '../lib/promoted'

import { useGameAction } from '../mutations/use-game-action'
import { useGameConfig } from '../queries/use-game'
import { AdRewardButton } from './AdRewardButton'
import { cabinetGame } from './cabinet-games'
import { ChanceStakes, ResultBadge } from './ChanceStakes'
import { FreeKickGame } from './FreeKickGame'
import { PlayTuning } from './PlayTuning'
import { RewardText } from './RewardText'
import { Settle } from './Settle'

function FreeKickChance({ seed, onFinish }: { seed: string, onFinish: (taps: AnyTaps) => void }) {
  return <FreeKickGame seed={seed} onFinish={onFinish as (taps: number[]) => void} chance />
}

/**
 * One match moment: what scoring would do, then start it (the server issues one round of the arcade game, at the
 * club's league), play it, and show what came of it. `started` skips the button for a live moment the player has
 * already chosen to take. A banked Big Chance can be skipped: the result stands and it leaves the bank.
 */
export function ChancePlay({ game, chance, started = false, onStart, onDone }: { game: GameResponse, chance: Chance, started?: boolean, onStart?: () => void, onDone: (result: GameResponse & ChanceResult | null) => void }) {
  const toast = useToast()
  const config = useGameConfig()
  const startedTicket = game.club.state.ticket?.kind === 'chance' && game.club.state.ticket.chance?.fixtureNo === chance.fixtureNo
  const [playing, setPlaying] = useState(started && startedTicket)
  const [result, setResult] = useState<(GameResponse & ChanceResult) | null>(null)
  const start = useGameAction(() => gameApi.startChance(chance.fixtureNo))
  const finish = useGameAction((taps: AnyTaps) => gameApi.finishChance(taps))
  const skip = useGameAction(() => gameApi.skipChance(chance.fixtureNo))
  const { state } = game.club
  const ticket = state.ticket?.kind === 'chance' && state.ticket.chance?.fixtureNo === chance.fixtureNo ? state.ticket : null
  const asked = useRef(false)

  const begin = () => {
    onStart?.()
    if (ticket) {
      setPlaying(true)
      return
    }
    start.mutate(undefined, { onSuccess: () => setPlaying(true), onError: error => toast.push(formatError(error), 'error') })
  }
  // A miss taken again (an ad, or the League Pass) is back in the bank under the same match: start it straight away,
  // here, so the button does what it says rather than leaving the miss on screen.
  const again = () => {
    setResult(null)
    start.mutate(undefined, { onSuccess: () => setPlaying(true), onError: error => toast.push(formatError(error), 'error') })
  }
  // A live moment the player chose to take starts straight away, once.
  useEffect(() => {
    if (!started || asked.current || startedTicket)
      return
    asked.current = true
    onStart?.()
    start.mutate(undefined, { onSuccess: () => setPlaying(true), onError: error => toast.push(formatError(error), 'error') })
  })

  if (playing && ticket?.cabinet) {
    // A free kick is the arcade's Free Kick, one kick, with the moment's own goal line; the server scores it the same.
    const Game = chance.kind === 'freekick' ? FreeKickChance : cabinetGame(CHANCE_CABINET[chance.kind])
    return (
      <div className="flex flex-col gap-3">
        <h3 className="text-primary">{`${CHANCE_NAME[chance.kind]}!`}</h3>
        {finish.isPending ? <span className="text-muted">Checking…</span> : null}
        <PlayTuning ticket={ticket}>
          <Game
            key={ticket.id}
            seed={ticket.seed}
            onFinish={taps => finish.mutate(taps, {
              onSuccess: (response) => {
                // The game has already played its own goal, save or miss sound; only the vibration and a promotion add to it.
                buzz(response.scored ? 'success' : 'error')
                telemetry.track('big_chance_played', { scored: response.scored })
                if (response.promotedTo) {
                  setTimeout(() => play('promoted'), 900)
                  reportPromotion(response.promotedTo)
                }
                setResult(response)
                setPlaying(false)
              },
              onError: (error) => {
                toast.push(formatError(error), 'error')
                setPlaying(false)
                onDone(null)
              },
            })}
          />
        </PlayTuning>
      </div>
    )
  }

  if (result) {
    const word = chance.kind === 'save' ? (result.scored ? 'Saved!' : 'It went in.') : (result.scored ? 'Scored!' : 'Missed.')
    return (
      <div className="flex flex-col items-center gap-3 border-2 border-primary bg-base-100 p-4 text-center" aria-label="Moment result">
        <span className={`font-display text-lg ${result.scored ? 'text-success' : 'text-muted'}`} role="status">{word}</span>
        {result.scored
          ? (
              <>
                <span className="font-display text-2xl tabular-nums">{`${result.goalsFor}–${result.goalsAgainst}`}</span>
                {result.after !== result.before
                  ? (
                      <span className="flex items-center gap-2 text-sm" aria-label={`The ${result.before} is now a ${result.after}`}>
                        <ResultBadge result={result.before} />
                        <span aria-hidden="true">→</span>
                        <ResultBadge result={result.after} />
                      </span>
                    )
                  : null}
                {result.points > 0 || result.coins > 0 ? <span className="text-lg text-success">{[result.points > 0 ? `+${result.points} ${result.points === 1 ? 'point' : 'points'}` : null, result.coins > 0 ? `+${result.coins} coins` : null].filter(Boolean).join(' · ')}</span> : null}
                {result.points === 0 && result.coins > 0 ? <span className="text-sm text-muted">Coins only: your club has moved up a league since.</span> : null}
                {result.promotedTo
                  ? (
                      <div className="flex flex-col items-center gap-1">
                        <span className="text-primary">{promotionWords(result.promotedTo, config, result.champion)}</span>
                        <span className="flex flex-wrap justify-center gap-x-3">
                          {result.rewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}-${reward.id ?? ''}`} reward={reward} />)}
                        </span>
                      </div>
                    )
                  : null}
              </>
            )
          : result.again
            ? (
                <>
                  <span>{chanceMissLine(chance)}</span>
                  <span>Unlucky! Your first one is on us: have another go.</span>
                  <button type="button" className="btn btn-accent min-h-12 w-full font-display text-xs" disabled={start.isPending} onClick={again}>Take it again</button>
                </>
              )
            : (
                <>
                  <span>{chanceMissLine(chance)}</span>
                  <span className="text-muted">No harm done: the result stands.</span>
                  <AdRewardButton game={game} reward="chance" label="Take it again" onDone={again} className="w-full" />
                </>
              )}
        <Settle className="flex w-full flex-col">
          <button type="button" className={`btn min-h-12 w-full ${result.again ? 'btn-ghost' : 'btn-primary'}`} disabled={start.isPending} onClick={() => onDone(result)}>{result.again ? 'Keep the draw' : 'Continue'}</button>
        </Settle>
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-primary">{`${CHANCE_NAME[chance.kind]} · ${leagueName(chance.tier, config)} match ${chance.fixtureNo + 1}`}</h3>
      <div className="bg-base-200 p-3" aria-label="What scoring does">
        <span className="pp-label">{chance.kind === 'save' ? 'Keep it out and' : 'Score and'}</span>
        <ChanceStakes chance={chance} state={state} />
      </div>
      <span>{chanceHow(chance.kind, config.moments)}</span>
      <span className="text-sm text-muted">One try, and it is free. Missing costs nothing.</span>
      <button type="button" className="btn btn-accent min-h-12 font-display text-xs" disabled={start.isPending || skip.isPending} onClick={begin}>{`Take the ${CHANCE_NAME[chance.kind].toLowerCase()}`}</button>
      {chance.live
        ? null
        : (
            <button
              type="button"
              className="btn btn-ghost btn-sm min-h-11 self-center text-muted"
              disabled={start.isPending || skip.isPending}
              onClick={() => skip.mutate(undefined, { onSuccess: () => onDone(null), onError: error => toast.push(formatError(error), 'error') })}
            >
              Skip this one
            </button>
          )}
    </div>
  )
}
