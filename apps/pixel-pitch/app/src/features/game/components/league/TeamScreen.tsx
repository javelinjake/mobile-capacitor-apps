import type { GameResponse } from '@ld/pixel-pitch-core'
import { FORMATIONS, generateRivals, leagueName, leagueTable, matchOdds, sideOf, upcomingFixtures } from '@ld/pixel-pitch-core'
import { EmptyState, LoadingState } from '@ld/ui'
import { formatPercent } from '@ld/utils/number/format-number'
import { Link } from 'react-router'
import { currentScore } from '../../lib/club'
import { useServerNow } from '../../lib/server-clock'
import { useCatalogue, useClub, useFixtures, useGameConfig } from '../../queries/use-game'
import { Countdown } from '../Countdown'
import { RivalShield } from '../RivalShield'

/**
 * A rival club in the club's league: their crest, rating and shape, the five who play for them, their record in the
 * table, every result against them this league, and when you meet next, with your odds as your lineup stands.
 */
export function TeamScreen({ index }: { index: number }) {
  const club = useClub()
  if (!club.data)
    return club.isPending ? <LoadingState message="Scouting…" /> : <EmptyState title="No club yet" />
  return <Team game={club.data} index={index} />
}

function Team({ game, index }: { game: GameResponse, index: number }) {
  const config = useGameConfig()
  const { lookup } = useCatalogue()
  const fixtures = useFixtures(60)
  const { league } = game.club.state
  const rival = generateRivals(league.tier, config)[index]
  const now = useServerNow(game)
  if (!rival) {
    return (
      <div className="flex flex-col gap-3">
        <EmptyState title="No such club" body="That club is not in your league." />
        <Link to="/league" className="btn btn-primary min-h-11">Back to the league</Link>
      </div>
    )
  }

  const rows = leagueTable({ league, clubName: game.club.name, config })
  const place = rows.findIndex(row => !row.isClub && row.index === index)
  const row = rows[place]
  const meetings = (fixtures.data ?? []).filter(fixture => fixture.no >= 0 && fixture.tier === league.tier && fixture.rival.index === index)
  const nextMeeting = upcomingFixtures(league, config, generateRivals(league.tier, config).length).find(fixture => fixture.rival.index === index)
  const score = currentScore(game, lookup, config)
  const odds = matchOdds(sideOf(game.club.state.formation, score), { formation: rival.formation, att: rival.att, def: rival.def }, config)

  return (
    <div className="flex flex-col gap-3">
      <section className="flex items-center gap-3 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label={rival.name}>
        <RivalShield index={rival.index} size={48} />
        <div className="flex min-w-0 flex-1 flex-col">
          <h2 className="truncate text-primary">{rival.name}</h2>
          <span className="text-sm text-muted">{`${leagueName(league.tier, config)} · ${FORMATIONS[rival.formation].name} (${rival.formation})`}</span>
        </div>
        <div className="flex flex-col items-end">
          <span className="pp-label">Rated</span>
          <span className="text-3xl leading-none font-bold tabular-nums">{rival.rating}</span>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-2" aria-label="Strength">
        <div className="flex flex-col bg-base-100 p-2.5 shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <span className="pp-label">Attack</span>
          <span className="text-xl font-bold tabular-nums">{Math.round(rival.att)}</span>
        </div>
        <div className="flex flex-col bg-base-100 p-2.5 shadow-[inset_0_0_0_2px_var(--color-slate)]">
          <span className="pp-label">Defence</span>
          <span className="text-xl font-bold tabular-nums">{Math.round(rival.def)}</span>
        </div>
      </section>

      <section className="flex flex-col gap-1.5" aria-label="Their side">
        <span className="pp-label">Their five</span>
        <ul className="flex flex-col gap-1">
          {rival.roles.map((role, slot) => (
            <li key={rival.names[slot]} className="flex min-h-10 items-center gap-3 bg-base-100 px-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
              <span className="w-10 font-display text-xs text-muted">{role}</span>
              <span className="flex-1 truncate">{rival.names[slot]}</span>
            </li>
          ))}
        </ul>
      </section>

      {row
        ? (
            <section className="flex flex-col gap-1 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="In the table">
              <span className="pp-label">{`In the table: ${place + 1}${['st', 'nd', 'rd'][place] ?? 'th'}`}</span>
              <span className="tabular-nums">{`Played ${row.played} · Won ${row.won} · Drawn ${row.drawn} · Lost ${row.lost}`}</span>
              <span className="tabular-nums">{`Goals ${row.goalsFor}–${row.goalsAgainst} · ${row.points} pts`}</span>
            </section>
          )
        : null}

      <section className="flex flex-col gap-1.5 bg-base-100 p-3 shadow-[inset_0_0_0_2px_var(--color-slate)]" aria-label="Next meeting">
        <span className="pp-label">Next meeting</span>
        {nextMeeting
          ? (
              <span>
                {'In '}
                <Countdown to={nextMeeting.kickoffAt} now={now} />
                {`. With your lineup as it is: win ${formatPercent(odds.win)}, draw ${formatPercent(odds.draw)}, lose ${formatPercent(odds.loss)}.`}
              </span>
            )
          : null}
        <Link to="/squad" className="btn btn-primary min-h-11">Set lineup</Link>
      </section>

      <section className="flex flex-col gap-1.5" aria-label="Results against them">
        <span className="pp-label">{`Against them in ${leagueName(league.tier, config)}`}</span>
        {meetings.length > 0
          ? (
              <ul className="flex flex-col gap-1">
                {meetings.map(fixture => (
                  <li key={fixture.no}>
                    <Link to={`/match/${fixture.no}`} className="flex min-h-11 items-center gap-3 bg-base-100 px-3 shadow-[inset_0_0_0_2px_var(--color-slate)]">
                      <span className="flex-1 text-sm text-muted">{new Date(fixture.kickoffAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
                      <span className="font-bold tabular-nums">{`${fixture.goalsFor}–${fixture.goalsAgainst}`}</span>
                      <span className="w-12 text-right text-sm">{fixture.result === 'win' ? 'Won' : fixture.result === 'draw' ? 'Drew' : 'Lost'}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )
          : <span className="text-muted">No meetings yet this league.</span>}
      </section>
    </div>
  )
}
