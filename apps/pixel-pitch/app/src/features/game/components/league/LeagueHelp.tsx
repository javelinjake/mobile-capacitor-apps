import type { GameConfig } from '@ld/pixel-pitch-core'
import { generateRivals, leagueName, promotionGate } from '@ld/pixel-pitch-core'
import { formatPercent } from '@ld/utils/number/format-number'

import { RewardText } from '../RewardText'

/** How the league works, in a few lines, from the live numbers and the club's own league. */
export function LeagueHelp({ tier, config }: { tier: number, config: GameConfig }) {
  const { league, prestige } = config
  const ratings = generateRivals(tier, config).map(rival => rival.rating)
  const gates = league.promotionPoints.map((points, index) => `${points} in ${leagueName(index + 1, config)}`).join(', ')
  return (
    <div className="flex flex-col gap-3 pb-2">
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">The ladder</h3>
        <span>{`${config.league.levels.map(level => (level.tiers > 1 ? `${level.name} ${level.tiers} to 1` : level.name)).join(', then ')}. Each league counts down to 1 before the next level starts. The Grand League is the top: going up from it wins its title, and the next season there starts again, stronger.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Matches</h3>
        {league.openingRun.maxMatches > 0 ? <span>{`In your first league you kick off each match yourself, free, as soon as you are ready, until you go up (or ${league.openingRun.maxMatches} matches). After that the gaps grow to the full timer, and a few matches a day can be brought forward with gems.`}</span> : null}
        <span>{`After that, a match every ${league.matchIntervalHours} hours against the other five clubs in turn, played with the lineup you leave. Win ${league.winPoints} points, draw ${league.drawPoints}, lose ${league.lossPoints}. Every match pays coins, even a loss. That is ${Math.round(24 / league.matchIntervalHours)} matches a day, and a Big Chance can turn a draw or a one-goal loss into more points.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Going up</h3>
        <span>{`You go up the moment your points reach the target: ${gates}, then +${league.prestigeGateStep} for each league after (${promotionGate(tier, config)} where you are). Points start again at 0 in the new league. There is no relegation.`}</span>
        <span className="flex flex-wrap items-center gap-x-2">
          Going up pays
          {league.promotionRewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}
        </span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">The table and the title</h3>
        <span>The other clubs play each other every round too, so the table is a real race. Be top of it when you reach the target and you go up as champions, with a gold trophy and more on top:</span>
        <span className="flex flex-wrap items-center gap-x-2">{league.titleRewards.map(reward => <RewardText key={`${reward.kind}-${reward.amount}`} reward={reward} />)}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Opponents</h3>
        <span>{`The clubs in ${leagueName(tier, config)} are rated ${Math.min(...ratings)} to ${Math.max(...ratings)}. Each league up is stronger, by ${league.rivalStep} a league to ${leagueName(5, config)} and ${league.rivalPrestigeStep} a league after it, up to ${league.rivalMaxRating}. Tap a club in the table to see their side.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Climbing bonus and titles</h3>
        <span>{`Every league past ${leagueName(5, config)} adds ${formatPercent(prestige.coinBonusPerTier, { signed: true })} coins from matches and the stadium, for good. Each Grand League title adds a star to your crest. Nothing you have collected is ever reset.`}</span>
      </section>
      <section className="flex flex-col gap-1">
        <h3 className="text-primary">Big Chances</h3>
        <span>A match you miss that ends level or a goal down banks a Big Chance. Score it later and that result moves up, in the table too.</span>
      </section>
    </div>
  )
}
