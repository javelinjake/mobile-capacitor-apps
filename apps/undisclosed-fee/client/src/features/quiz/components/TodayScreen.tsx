import type { TodayResponse } from '@ld/undisclosed-fee-core'
import { ListGroup, ListItem, ScreenContent } from '@ld/mobile-ui'
import { useServerNow } from '@ld/react-utils'
import { Banner, BannerStack, Countdown, ErrorState, LoadingState, Reveal, Ticker } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { MatesLink } from '../../../components/game/MatesLink'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameConfig } from '../../../config/client'
import { gameKeys, useToday } from '../../../hooks/use-game'
import { countWord } from '../../../utils/count-word'
import { formatError } from '../../../utils/format-error'
import { LeagueRows } from './LeagueRows'
import { Welcome } from './Welcome'

function isFirstVisit(today: TodayResponse) {
  return today.status === 'not-started' && today.profile.daysPlayed === 0 && today.leagues.length === 0
}

/** Today: the five, the countdown to midnight, the player's leagues and the "Latest" ticker. */
export function TodayScreen() {
  const { data: today, dataUpdatedAt, error, isPending } = useToday()
  const client = useQueryClient()
  // Measured when the response arrived, not at render: a copy restored from the cache would put the clock back.
  const now = useServerNow(today?.now, 1000, dataUpdatedAt)

  if (isPending)
    return <LoadingState message="Opening the window…" />
  if (!today)
    return <ScreenContent><ErrorState title="Could not load today" body={formatError(error)} /></ScreenContent>
  if (isFirstVisit(today))
    return <Welcome />

  return (
    <>
      <WindowHeader title="Undisclosed Fee" home={false} closesAt={today.closesAt} now={now} onClosed={() => void client.invalidateQueries({ queryKey: gameKeys.all })} />
      <ScreenContent>
        <div className="-mx-4 flex flex-col gap-6 pb-2">
          {today.status === 'finished'
            ? (
                <section className="flex flex-col gap-3">
                  <BannerStack>
                    <Banner tone="error" size="sm" live>Deals done</Banner>
                    <Banner tone="neutral" size="lg" delay={100}>You spent</Banner>
                    <Banner size="2xl" delay={200}>{formatFee(today.totalSpend)}</Banner>
                  </BannerStack>
                  <Reveal motion="rise" delay={300} className="flex flex-col gap-2 px-4">
                    <p className="text-lg text-base-content/70">
                      The next five are in at midnight:
                      {' '}
                      <Countdown to={today.closesAt} now={now} format="short" className="text-base-content" />
                    </p>
                    <MatesLink leagues={today.leagues} className="btn btn-primary ld-display min-h-14 text-2xl" />
                    <Link to="/summary" className={`btn ld-display ${today.leagues.length ? 'btn-outline min-h-12 text-xl' : 'btn-primary min-h-14 text-2xl'}`}>Your window</Link>
                  </Reveal>
                </section>
              )
            : (
                <section className="flex flex-col gap-3">
                  <BannerStack>
                    <Banner tone="error" size="sm" live>{today.status === 'in-progress' ? 'Clock running' : 'Just in'}</Banner>
                    <Banner tone="neutral" size="xl" delay={100}>Today's five</Banner>
                    <Banner size="xl" delay={200}>{today.status === 'in-progress' ? 'Unfinished' : 'Are in'}</Banner>
                  </BannerStack>
                  <Reveal motion="rise" delay={300} className="flex flex-col gap-3 px-4">
                    <p className="text-xl text-base-content/70">
                      {today.status === 'in-progress'
                        ? `${today.signings.length} of ${today.questionsPerDay} signed, ${formatFee(today.totalSpend)} so far. The clock keeps running.`
                        : `${countWord(today.questionsPerDay)} questions. ${gameConfig().answerSeconds} seconds each. One go.`}
                    </p>
                    <Link to="/play" className="btn btn-primary ld-display min-h-14 text-2xl">{today.status === 'in-progress' ? 'Play on' : 'Play now'}</Link>
                  </Reveal>
                </section>
              )}

          <section className="flex flex-col gap-2 px-4">
            <h2 className="ld-label text-sm text-base-content/70">Your leagues today</h2>
            {today.leagues.length > 0
              ? <LeagueRows leagues={today.leagues} />
              : (
                  <div className="flex flex-col gap-2 bg-base-200 p-4">
                    <p className="text-lg">It is better with mates. Start a league and send them the link.</p>
                    <Link to="/leagues/new" className="btn btn-outline ld-display min-h-12 text-xl">Start a league</Link>
                  </div>
                )}
          </section>

          <section className="px-4">
            <ListGroup label="Past days" className="bg-base-200">
              <ListItem
                to="/past"
                title={<span className="ld-display text-2xl leading-none">Past days</span>}
                subtitle={<span className="ld-label">Missed a day? Play it. It doesn't count.</span>}
                end={<span aria-hidden="true" className="ld-display text-2xl text-base-content/70">›</span>}
              />
            </ListGroup>
          </section>
        </div>
      </ScreenContent>
      {today.latest.length > 0 ? <Ticker label="Latest" items={today.latest.map(line => line.toUpperCase())} /> : null}
    </>
  )
}
