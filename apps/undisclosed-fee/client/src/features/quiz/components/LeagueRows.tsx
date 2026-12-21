import type { LeagueToday } from '@ld/undisclosed-fee-core'
import { ListGroup, ListItem } from '@ld/mobile-ui'
import { StepPips } from '@ld/ui'

/** The player's leagues on Today: who has played, as squares in table order. */
export function LeagueRows({ leagues }: { leagues: LeagueToday[] }) {
  return (
    <ListGroup label="Your leagues today">
      {leagues.map(league => (
        <ListItem
          key={league.id}
          to={`/leagues/${league.id}`}
          title={<span className="ld-display text-2xl leading-none">{league.name}</span>}
          subtitle={(
            <span className="ld-label">
              {league.played}
              {' '}
              of
              {' '}
              {league.members}
              {' '}
              played
            </span>
          )}
          end={<StepPips shape="square" collapseAfter={8} label={`${league.played} of ${league.members} played`} states={league.playedFlags.map(played => (played ? 'done' : 'todo'))} />}
        />
      ))}
    </ListGroup>
  )
}
