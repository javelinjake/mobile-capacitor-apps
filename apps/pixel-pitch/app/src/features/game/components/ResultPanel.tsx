import type { FixtureResult } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'
import { useEffect } from 'react'
import { art } from '../lib/art'

import { scorersOf } from '../lib/fixture'
import { promotionWords } from '../lib/league-names'
import { reportPromotion } from '../lib/promoted'
import { useClub, useGameConfig } from '../queries/use-game'
import { NextSteps } from './NextSteps'
import { RewardText } from './RewardText'

/**
 * What a match paid and who scored, shown when it ends: coins and points (already paid, nothing to claim), and on
 * promotion what going up paid too. Shared by the pitch and text views. The way on (Continue) is pinned to the bottom
 * of the screen by the match view.
 */
export function ResultPanel({ fixture, clubName }: { fixture: FixtureResult, clubName: string }) {
  const config = useGameConfig()
  const { data: game } = useClub()
  const scorers = scorersOf(fixture)
  // The trophy says whether that promotion was as champions (top of the table when the club went up).
  const champion = fixture.promotedTo ? Boolean(game?.club.state.trophies.find(trophy => trophy.tier === fixture.promotedTo)?.champion) : false
  const rewards = [...config.league.promotionRewards, ...(champion ? config.league.titleRewards : [])]
  const friendly = fixture.no < 0
  // A promotion is first seen here when the player watched the match that won it (the club news has the rest).
  useEffect(() => {
    if (fixture.promotedTo)
      reportPromotion(fixture.promotedTo)
  }, [fixture.promotedTo])
  return (
    <div className="flex flex-col items-center gap-2 border-2 border-primary bg-base-100 p-4">
      <img src={art(`text/banner_${fixture.result}.png`)} alt={fixture.result} className="pixel h-auto w-40" />
      <span className="text-xl" aria-label="Paid">{`+${fixture.coins} coins${fixture.points ? ` · +${fixture.points} pts` : ''}`}</span>
      {friendly ? null : <span className="text-sm text-muted">Paid into your club already.</span>}
      {friendly ? <span className="text-muted">A friendly: coins, but no league points.</span> : null}
      {fixture.warmupBonus > 0 ? <span className="text-muted">{`Your warm-up gave ${formatPercent(fixture.warmupBonus, { signed: true })} attack.`}</span> : null}
      {fixture.promotedTo
        ? (
            <div className="flex flex-col items-center gap-1" aria-label="Promotion">
              <img src={art('text/banner_promoted.png')} alt="Promoted" className="pixel h-auto w-48" />
              <span className="text-lg text-primary">{promotionWords(fixture.promotedTo, config, champion)}</span>
              {champion ? <span className="text-sm text-success">Top of the table: the title rewards are in too.</span> : null}
              <span className="flex flex-wrap justify-center gap-x-3">
                {rewards.map((reward, at) => <RewardText key={`${reward.kind}-${reward.amount}-${at < config.league.promotionRewards.length ? 'p' : 't'}`} reward={reward} />)}
              </span>
            </div>
          )
        : null}
      {scorers.length > 0
        ? (
            <div className="grid w-full grid-cols-2 gap-x-3 text-lg" aria-label="Scorers">
              <span className="truncate font-display text-xs">{clubName}</span>
              <span className="truncate text-right font-display text-xs">{fixture.rival.name}</span>
              <ul className="flex flex-col">
                {scorers.filter(goal => goal.side === 'for').map(goal => <li key={`f${goal.minute}${goal.name}`} className="text-success">{`${goal.name} ${goal.minute}'`}</li>)}
              </ul>
              <ul className="flex flex-col text-right">
                {scorers.filter(goal => goal.side === 'against').map(goal => <li key={`a${goal.minute}${goal.name}`} className="text-error">{`${goal.name} ${goal.minute}'`}</li>)}
              </ul>
            </div>
          )
        : <span className="text-muted">No goals.</span>}
      {friendly ? null : <div className="w-full"><NextSteps /></div>}
    </div>
  )
}
