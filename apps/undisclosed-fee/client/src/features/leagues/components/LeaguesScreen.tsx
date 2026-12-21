import { ListGroup, ListItem, ScreenContent } from '@ld/mobile-ui'
import { EmptyState, ErrorState, LoadingState } from '@ld/ui'
import { ordinal } from '@ld/utils/string/ordinal'
import { Link } from 'react-router'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { useLeagues } from '../../../hooks/use-game'
import { formatError } from '../../../utils/format-error'

/** The Leagues tab: every league the player is in, and how today stands in each. */
export function LeaguesScreen() {
  const { data, error, isPending } = useLeagues()
  return (
    <>
      <WindowHeader title="Your leagues" home={false} />
      <ScreenContent>
        <div className="flex flex-col gap-4">
          {isPending ? <LoadingState message="Finding your leagues…" /> : null}
          {!isPending && !data ? <ErrorState title="Could not load your leagues" body={formatError(error)} /> : null}
          {data && data.leagues.length === 0 ? <EmptyState title="No leagues yet" body="Start one and send your mates the link, or join one from a link a mate sent you." /> : null}
          {data && data.leagues.length > 0
            ? (
                <ListGroup label="Your leagues">
                  {data.leagues.map(league => (
                    <ListItem
                      key={league.id}
                      to={`/leagues/${league.id}`}
                      title={<span className="ld-display text-2xl leading-none">{league.name}</span>}
                      subtitle={(
                        <span className="ld-label">
                          {league.played === 0
                            ? 'Nobody has played yet.'
                            : `${league.played} of ${league.members} played today.${league.myRank ? ` You're ${ordinal(league.myRank)}.` : ''}`}
                        </span>
                      )}
                      end={(
                        <span className="ld-label text-sm text-base-content/70">
                          {league.members}
                          {' '}
                          {league.members === 1 ? 'member' : 'members'}
                        </span>
                      )}
                    />
                  ))}
                </ListGroup>
              )
            : null}
          {/* Below the list, so they arrive with it: drawn sooner, they jump down the screen when it lands. */}
          {isPending
            ? null
            : (
                <>
                  <p className="text-base text-base-content/70">One daily game counts in every league you're in.</p>
                  <Link to="/leagues/new" className="btn btn-primary ld-display min-h-14 text-2xl">Start a league</Link>
                  <Link to="/join" className="btn btn-outline ld-display min-h-12 text-xl">Join with a link</Link>
                </>
              )}
        </div>
      </ScreenContent>
    </>
  )
}
