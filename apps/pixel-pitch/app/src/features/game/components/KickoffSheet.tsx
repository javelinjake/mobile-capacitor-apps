import type { FormationId, FormationOption, GameResponse, KickoffQuote } from '@ld/pixel-pitch-core'
import { BottomSheet } from '@ld/mobile-ui'
import { FORMATIONS, kickoffPrice, matchOdds, matchWarmup, sideOf } from '@ld/pixel-pitch-core'
import { useToast } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { telemetry } from '@/lib/telemetry/telemetry'
import { formatError } from '@/utils/format-error'
import { gameApi } from '../api/game-api'
import { useBestFormation } from '../lib/best-formation'
import { currentScore, kitOf, nextRival, rivalSide, squadCards } from '../lib/club'
import { useServerNow } from '../lib/server-clock'
import { useGemConfirm } from '../lib/use-gem-confirm'
import { useGameAction } from '../mutations/use-game-action'
import { useCatalogue, useGameConfig } from '../queries/use-game'
import { LineupPitch } from './squad/LineupPitch'

/**
 * The last look before a match: the five on the pitch as they will play, the score against the rival and the odds,
 * any empty slot flagged, then Kick off (straight into the match) or Change line-up. For a league match brought
 * forward or a friendly; tapping a player goes to the squad.
 */
export function KickoffSheet({ game, open, kind, onClose }: { game: GameResponse, open: boolean, kind: 'league' | 'friendly', onClose: () => void }) {
  const config = useGameConfig()
  const toast = useToast()
  const navigate = useNavigate()
  const { lookup } = useCatalogue()
  const kickoff = useGameAction((quote: KickoffQuote) => gameApi.kickOffNow(quote))
  const gemConfirm = useGemConfirm(game.club.state.idle.gems)
  const friendly = useGameAction(() => gameApi.playFriendly())
  const lineup = useGameAction(
    (input: { formation: FormationId, lineup: Array<string | null> }) => gameApi.setLineup(input.formation, input.lineup),
    (current, input) => ({ ...current, club: { ...current.club, state: { ...current.club.state, formation: input.formation, lineup: input.lineup } } }),
  )
  const { best, isBest } = useBestFormation(game)
  const now = useServerNow(game)
  const { state } = game.club
  const price = kickoffPrice(state, config, now)
  const squad = useMemo(() => squadCards(game, lookup, config), [game, lookup, config])
  const byId = useMemo(() => new Map(squad.map(entry => [entry.card.id, entry])), [squad])
  const score = currentScore(game, lookup, config)
  const rival = nextRival(game, config)
  const warmup = kind === 'league' ? matchWarmup(state, config, state.league.nextKickoffAt) : 0
  const odds = matchOdds(sideOf(state.formation, score), rivalSide(rival), config, warmup)
  const empty = state.lineup.filter(id => !id).length
  const pending = kickoff.isPending || friendly.isPending || lineup.isPending
  const switchTo = (option: FormationOption) => lineup.mutate(
    { formation: option.formation, lineup: option.ids },
    { onError: error => toast.push(formatError(error), 'error') },
  )
  const toSquad = () => {
    onClose()
    navigate('/squad')
  }
  const start = () => {
    if (kind === 'friendly') {
      friendly.mutate(undefined, {
        onSuccess: (response) => {
          onClose()
          navigate(`/match/${response.fixture.no}`)
        },
        onError: error => toast.push(formatError(error), 'error'),
      })
      return
    }
    // The match and price on screen, from the same club response that showed them.
    const go = () => kickoff.mutate({ fixtureNo: state.league.fixtureNo, gems: price.free ? 0 : price.gems }, {
      onSuccess: (response) => {
        telemetry.track('kickoff_now', { free: price.free, fixture: response.fixture.no })
        onClose()
        navigate(`/match/${response.fixture.no}`)
      },
      onError: error => toast.push(formatError(error), 'error'),
    })
    if (price.free)
      go()
    else
      gemConfirm.ask({ gems: price.gems, what: 'kicking off now', note: 'Waiting for the kick-off is free.', run: go })
  }

  return (
    <BottomSheet open={open} title={kind === 'friendly' ? 'Your line-up for the friendly' : 'Your line-up'} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-bold">{`${FORMATIONS[state.formation].name} · score ${score.overall}`}</span>
          <span className="truncate text-sm text-muted">{kind === 'friendly' ? 'Friendly' : `v ${rival.name} · ${rival.rating}`}</span>
        </div>
        <LineupPitch formation={state.formation} lineup={state.lineup} byId={byId} score={score} kit={kitOf(game)} onSlot={toSquad} />
        {kind === 'league' ? <span className="text-sm tabular-nums">{`Win ${formatPercent(odds.win)} · Draw ${formatPercent(odds.draw)} · Loss ${formatPercent(odds.loss)}`}</span> : null}
        {kind === 'league' && !isBest && best
          ? (
              // Another formation, with its best five, gives better odds against this rival: one tap to switch, here.
              <div className="flex flex-col gap-1.5 border-2 border-primary p-2.5" aria-label="Better formation">
                <span className="text-sm">{`${FORMATIONS[best.formation].name} gives you better odds against ${rival.name}.`}</span>
                <button type="button" data-sound="swap" className="btn btn-primary h-auto min-h-12 px-3 py-2 leading-snug whitespace-normal" disabled={pending} onClick={() => switchTo(best)}>
                  {`Switch to ${FORMATIONS[best.formation].name} with your best five: win ${formatPercent(best.odds.win)}`}
                </button>
              </div>
            )
          : null}
        {empty > 0
          ? <span className="text-sm font-bold text-warning" role="alert">{`${empty} empty ${empty === 1 ? 'slot' : 'slots'}: you would play a player short.`}</span>
          : null}
        <button type="button" className="btn btn-warning h-13 text-lg" data-hint="kickoff-go" disabled={pending} onClick={start}>
          {kickoff.isPending || friendly.isPending ? 'Kicking off…' : kind === 'league' && !price.free ? `Kick off · ${price.gems} gems` : 'Kick off'}
        </button>
        {gemConfirm.dialog}
        <button type="button" className="btn btn-outline min-h-11" disabled={pending} onClick={toSquad}>Change line-up</button>
      </div>
    </BottomSheet>
  )
}
