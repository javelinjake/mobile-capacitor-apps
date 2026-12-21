import type { GameResponse } from '@ld/pixel-pitch-core'
import { gauntletLadderStatus, gauntletPlaying, gauntletStartRung, leagueName, tacticsBoost, teamName } from '@ld/pixel-pitch-core'
import { LoadingState } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { LADDER_NAME, LADDER_RULE, ladderPage } from '../../lib/gauntlet'
import { useGauntletView } from '../../lib/use-gauntlet-view'
import { useCatalogue, useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'

/**
 * The Gauntlet: three weekly ladders of matches against sides a little stronger every rung, to leave running. The
 * week's theme (a nation and an album team play a little better on their ladders), when it resets, and each ladder:
 * the rung reached, the place on its table, or what is missing to play it. One ladder plays at a time: with a match
 * on, Resume goes to it. Read again when the week turns over, so Monday shows the new week.
 */
export function GauntletHome({ game }: { game: GameResponse }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const { query, current: week, refresh, now } = useGauntletView(game)
  const { state } = game.club
  const ctx = { cards: game.cards, players: lookup, config }

  if (query.isPending || (query.data && !week))
    return <LoadingState message="Loading the Gauntlet…" />
  if (!week)
    return <span className="text-muted">Connect to play the Gauntlet.</span>
  if (!week.open) {
    return (
      <section className="flex flex-col gap-2 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="The Gauntlet">
        <span className="font-display text-accent">The Gauntlet</span>
        <span>{`Opens in ${leagueName(config.gauntlet.openTier, config)}. Three ladders of matches to leave running, against sides a little stronger every rung.`}</span>
      </section>
    )
  }

  const { theme } = week
  const tactics = tacticsBoost(state, config)
  const playing = gauntletPlaying(week.ladders.flatMap(entry => (entry.run ? [entry.run] : [])), now)
  return (
    <div className="flex flex-col gap-3">
      {playing
        ? <Link to={ladderPage(playing.ladder)} className="btn btn-primary min-h-12">{`Resume ${LADDER_NAME[playing.ladder]}`}</Link>
        : null}
      <section className="flex flex-col gap-1 bg-raised p-3" aria-label="This week">
        <div className="flex items-baseline justify-between gap-2">
          <span className="font-display text-accent">{theme.name}</span>
          <span className="text-sm text-muted">
            {'Resets in '}
            <Countdown to={week.resetsAt} now={now} onDone={refresh} />
          </span>
        </div>
        <span className="text-sm">{`An all-${theme.nation} five plays ${formatPercent(config.gauntlet.themeBoost)} better on Nations this week, and five from ${teamName(theme.team)} on Clubs.`}</span>
        <span className="text-sm text-muted">{tactics > 0 ? `Tactics Room: ${formatPercent(tactics)} stronger on every ladder.` : 'Build the Tactics Room on the grounds to play stronger here.'}</span>
      </section>

      <ul className="flex flex-col gap-2" aria-label="Ladders">
        {week.ladders.map((entry) => {
          const status = gauntletLadderStatus(entry.ladder, ctx)
          const rung = entry.run?.rung ?? gauntletStartRung(entry.lastWeekBest, config)
          const playing = entry.run?.match && now < entry.run.match.endsAt
          return (
            <li key={entry.ladder}>
              <Link
                to={ladderPage(entry.ladder)}
                className={`flex items-center gap-3 bg-base-100 p-3 ${status.open ? 'shadow-[inset_0_0_0_3px_var(--color-accent)]' : 'opacity-70 shadow-[inset_0_0_0_2px_var(--color-slate)]'}`}
                aria-label={`${LADDER_NAME[entry.ladder]} ladder`}
              >
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-display">{LADDER_NAME[entry.ladder]}</span>
                  <span className="text-sm text-muted">{LADDER_RULE[entry.ladder]}</span>
                  {status.open
                    ? <span className="text-sm">{playing ? `Playing rung ${rung}` : entry.run ? `Rung ${rung}${entry.rank ? ` · #${entry.rank} this week` : ''}` : rung > 1 ? `Starts at rung ${rung} (half of last week's best)` : 'Starts at rung 1'}</span>
                    : <span className="text-sm text-warning">{status.closest ? `Needs five from one ${entry.ladder === 'nations' ? 'nation' : 'album team'}: ${status.closest.name} ${status.closest.have} of ${status.closest.need}` : 'Sign more players'}</span>}
                </span>
                <span className="text-xl" aria-hidden="true">›</span>
              </Link>
            </li>
          )
        })}
      </ul>

      <span className="text-sm text-muted">{`Each rung pays the first time you win it each week, up to rung ${config.gauntlet.rungRewardsUntil}, and every ${config.gauntlet.chestEvery}th rung has a chest, for good. Matches play on their own: change the team between them if you like.`}</span>
    </div>
  )
}
