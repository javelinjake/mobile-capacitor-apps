import type { SummaryResponse } from '@ld/undisclosed-fee-core'
import { ScreenContent } from '@ld/mobile-ui'
import { useServerNow } from '@ld/react-utils'
import { Banner, BannerStack, ErrorState, LoadingState, Reveal } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { AnswersSheet } from '../../../components/game/AnswersSheet'
import { MatesLink } from '../../../components/game/MatesLink'
import { PastStrip } from '../../../components/game/PastStrip'
import { SigningList } from '../../../components/game/SigningList'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { useSummary, useToday } from '../../../hooks/use-game'
import { dayLabel } from '../../../utils/day-label'
import { formatError } from '../../../utils/format-error'

/** How the total compares with everyone who really played that day. A late game is only ever "would have". */
function compared(summary: SummaryResponse, day: string | undefined, late: boolean): string | null {
  if (summary.percentBeaten === null)
    return null
  if (late)
    return summary.percentBeaten === 0 ? 'It would have been the biggest spend that day' : `It would have been lower than ${summary.percentBeaten}% of players that day`
  const when = day ? 'that day' : 'today'
  return summary.percentBeaten === 0 ? `The biggest spend of anyone ${when}` : `Lower than ${summary.percentBeaten}% of players ${when}`
}

/**
 * "Your window": the five signings, the total and how it compares, then on to the mates. With no `day` it is today's.
 * With a `day` it is a closed day from Past days: one the player really played, or with `late` one they played late
 * for nothing, which says so and has no "my answer should have counted".
 */
export function SummaryScreen({ day, late = false }: { day?: string, late?: boolean }) {
  const navigate = useNavigate()
  const { data: summary, error, isPending } = useSummary(day, late)
  const { data: today, dataUpdatedAt } = useToday()
  // The countdown is to today's close, so the clock comes from the same response, measured when it arrived.
  const now = useServerNow(today?.now, 1000, dataUpdatedAt)
  const [answersIndex, setAnswersIndex] = useState<number | null>(null)

  const header = day
    ? <WindowHeader title={dayLabel(day, 'short')} onBack={() => navigate('/past')} />
    : <WindowHeader title="Your window" closesAt={today?.closesAt} now={now} />

  if (isPending)
    return <LoadingState message="Adding it up…" />
  if (!summary) {
    return (
      <>
        {day ? header : null}
        <ScreenContent><ErrorState title="No window yet" body={formatError(error)} /></ScreenContent>
      </>
    )
  }

  const leagues = today?.leagues ?? []
  const comparison = compared(summary, day, late)
  return (
    <>
      {header}
      {late ? <PastStrip /> : null}
      <ScreenContent>
        <div className="-mx-4 flex flex-col gap-5">
          <div className="px-4">
            <SigningList
              label="Your signings"
              signings={summary.signings.map(signing => ({ index: signing.index, name: signing.person?.name ?? null, fee: signing.fee, band: signing.band, miss: signing.miss }))}
              // Once the five are done, each opens every valid answer to that question.
              onSelect={summary.finished ? setAnswersIndex : undefined}
              selectHint="See every answer"
            />
          </div>
          {summary.finished ? <p className="-mt-3 px-4 text-sm text-base-content/70">Tap a signing to see every valid answer and what it cost.</p> : null}
          {summary.finished
            ? (
                <section className="flex flex-col gap-2">
                  <BannerStack>
                    <Banner tone="neutral" size="md" delay={700}>Total spend</Banner>
                    <Banner size="2xl" delay={820}>{formatFee(summary.totalSpend)}</Banner>
                  </BannerStack>
                  {comparison ? <Reveal motion="rise" delay={1000} as="p" className="ld-label px-4 text-lg text-base-content/70">{comparison}</Reveal> : null}
                </section>
              )
            : <p className="px-4 text-lg">The rest of your five are still to play.</p>}
          {day
            ? (
                <div className="flex flex-col gap-2 px-4 pb-2">
                  {summary.finished
                    ? <MatesLink leagues={leagues} day={day} className="btn btn-primary ld-display min-h-14 text-2xl">See what your league signed that day</MatesLink>
                    : <Link to={`/past/${day}/play`} className="btn btn-primary ld-display min-h-14 text-2xl">Play on</Link>}
                  <Link to="/past" className="btn btn-outline ld-display min-h-12 text-xl">More past days</Link>
                </div>
              )
            : (
                <div className="flex flex-col gap-2 px-4 pb-2">
                  {summary.finished
                    ? leagues.length > 0
                      ? <MatesLink leagues={leagues} className="btn btn-primary ld-display min-h-14 text-2xl" />
                      : (
                          <div className="flex flex-col gap-2 bg-base-200 p-4">
                            <p className="text-lg">Now the fun part: see what your mates would have signed. Start a league and send them the link.</p>
                            <Link to="/leagues/new" className="btn btn-primary ld-display min-h-14 text-2xl">Start a league</Link>
                            <Link to="/join" className="btn btn-outline ld-display min-h-12 text-xl">Join with a link</Link>
                          </div>
                        )
                    : <Link to="/play" className="btn btn-primary ld-display min-h-14 text-2xl">Play on</Link>}
                  {summary.finished ? <Link to="/report" className="btn btn-ghost ld-label min-h-11 text-base">My answer should have counted</Link> : null}
                </div>
              )}
        </div>
      </ScreenContent>
      <AnswersSheet day={summary.day} index={answersIndex} note={summary.signings.find(s => s.index === answersIndex)?.miss?.line} onClose={() => setAnswersIndex(null)} />
    </>
  )
}
