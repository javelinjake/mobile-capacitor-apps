import type { Chance, ClubNews, FixtureResult } from '@ld/pixel-pitch-core'
import { Link } from 'react-router'
import { Icon } from '../sprites'

type MatchesNews = NonNullable<ClubNews['matches']>

const RESULT_TONE = { win: 'text-success', draw: 'text-warning', loss: 'text-error' } as const
const MATCHES_SHOWN = 3

/**
 * The league matches played while away, in one line and a short list: the record, the coins they already paid in, and
 * the newest few, each opening its report. A match that left a Big Chance says so, which is why there can be fewer
 * chances than matches: only a draw or a one-goal loss leaves one.
 */
export function WelcomeMatches({ fixtures, chances, event, onOpen }: { fixtures: readonly FixtureResult[], chances: readonly Chance[], event: MatchesNews, onOpen: () => void }) {
  const played: FixtureResult[] = fixtures.filter(fixture => fixture.no >= 0).sort((a, b) => b.kickoffAt - a.kickoffAt)
  const shown = played.slice(0, MATCHES_SHOWN)
  const withChance = new Set(chances.map(chance => chance.fixtureNo))
  return (
    <section className="flex w-full flex-col gap-1.5" aria-label="Matches played">
      <span className="flex items-center gap-1.5 text-lg">
        <Icon path="icons/ui_whistle.png" />
        <span>{`${event.played} ${event.played === 1 ? 'match' : 'matches'} · ${event.won} W · ${event.drawn} D · ${event.lost} L`}</span>
      </span>
      <span className="flex items-center gap-1.5 text-success">
        <Icon path="icons/currency_coin.png" />
        <span>{`+${event.coins.toLocaleString('en-GB')} coins, already in your wallet`}</span>
      </span>
      {shown.length > 0
        ? (
            <ul className="flex flex-col">
              {shown.map(fixture => (
                <li key={fixture.no}>
                  <Link to={`/match/${fixture.no}`} onClick={onOpen} className="flex min-h-11 items-center justify-between gap-2 border-b border-base-300">
                    <span className="min-w-0 truncate">{`v ${fixture.rival.name}`}</span>
                    <span className="flex shrink-0 items-center gap-2">
                      {withChance.has(fixture.no) ? <span className="bg-accent px-1 text-xs font-bold text-accent-content">BIG CHANCE</span> : null}
                      <span className="tabular-nums">{`${fixture.goalsFor}–${fixture.goalsAgainst}`}</span>
                      <span className={`font-display text-xs ${RESULT_TONE[fixture.result]}`}>{fixture.result[0].toUpperCase()}</span>
                      <span className="text-primary" aria-hidden="true">›</span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )
        : null}
      {event.played > shown.length ? <span className="text-sm text-muted">{`The other ${event.played - shown.length} are on the League screen.`}</span> : null}
      {event.skipped > 0 ? <span className="text-sm text-muted">{`${event.skipped} older matches were not played while you were away.`}</span> : null}
    </section>
  )
}
