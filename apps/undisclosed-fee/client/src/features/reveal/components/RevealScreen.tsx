import type { Reacting } from './RevealBody'
import { BottomSheet, ScreenContent, ScreenFooter, SegmentedControl } from '@ld/mobile-ui'
import { ErrorState, IconButton, LoadingState, useToast } from '@ld/ui'
import { isDayKey } from '@ld/utils/date/local-time'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { AnswersSheet } from '../../../components/game/AnswersSheet'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useLeagues, useReveal } from '../../../hooks/use-game'
import { useShareWhoPlayed } from '../../../hooks/use-share-who-played'
import { gameApi } from '../../../lib/game/game-api'
import { dayLabel } from '../../../utils/day-label'
import { formatError } from '../../../utils/format-error'
import { matesByAnswer } from '../lib/mates-by-answer'
import { RevealBody } from './RevealBody'

/**
 * Deadline day: the day's stories, then every mate's answer to every question. Locked until the player has finished the
 * day; it fills in as mates play. With `?day=` it is a closed day's answers, opened from a past day's result: named by
 * its date, with nothing to share.
 */
export function RevealScreen() {
  const { leagueId = '' } = useParams()
  const navigate = useNavigate()
  const client = useQueryClient()
  const toast = useToast()
  const [search] = useSearchParams()
  const asked = search.get('day')
  const day = isDayKey(asked) ? asked : undefined
  const { data, error, isPending } = useReveal(leagueId, day)
  const { data: mine } = useLeagues()
  const { share, sharing } = useShareWhoPlayed(leagueId)
  const [reacting, setReacting] = useState<Reacting | null>(null)
  const [answersIndex, setAnswersIndex] = useState<number | null>(null)

  const react = (emoji: string) => {
    if (!reacting)
      return
    const mine = reacting.cell.reactions.find(r => r.mine)?.emoji
    gameApi.react(leagueId, reacting.cell.signingId, mine === emoji ? null : emoji)
      .then(() => client.invalidateQueries({ queryKey: gameKeys.reveal(leagueId, day) }))
      .catch(reason => toast.push(formatError(reason), 'error'))
      .finally(() => setReacting(null))
  }

  return (
    <>
      <WindowHeader
        title={day ? dayLabel(day, 'short') : 'Deadline day'}
        onBack={() => navigate(-1)}
        // "Who's played" is today's card: a closed day has nobody left to chase.
        actions={day ? undefined : <IconButton icon="share" label="Share who's played" disabled={sharing} onClick={() => void share()} />}
      />
      <ScreenContent>
        <div className="-mx-4 flex flex-col gap-5">
          {/* In more than one league: flip between them here. It replaces this page, so Back still leaves the reveal. */}
          {mine && mine.leagues.length > 1
            ? (
                <div className="px-4">
                  <SegmentedControl variant="blocks" scroll label="League" value={leagueId} onChange={id => navigate(`/leagues/${id}/reveal${day ? `?day=${day}` : ''}`, { replace: true })} options={mine.leagues.map(league => ({ value: league.id, label: league.name }))} />
                </div>
              )
            : null}
          {isPending ? <LoadingState inline message="Opening the envelope…" /> : null}
          {!isPending && !data ? <div className="px-4"><ErrorState title="Could not load the reveal" body={formatError(error)} /></div> : null}
          {/* Keyed by league: switching swaps this part only. The header, the league tabs and the footer stay put. */}
          {data ? <RevealBody key={data.league.id} data={data} past={Boolean(day)} onReact={setReacting} onAnswers={setAnswersIndex} /> : null}
        </div>
      </ScreenContent>
      <ScreenFooter>
        <Link to={`/leagues/${leagueId}`} className="btn btn-primary ld-display min-h-12 flex-1 text-xl">League table</Link>
      </ScreenFooter>
      <BottomSheet open={Boolean(reacting)} title={`React to ${reacting?.name ?? ''} signing`} onClose={() => setReacting(null)}>
        {reacting?.cell.miss
          ? (
              <p className="pb-3 text-lg font-semibold leading-tight">
                <span className="ld-label pr-2 text-error">{reacting.cell.panic === 'wrong' ? `${reacting.cell.name}.` : reacting.cell.miss.tag}</span>
                {reacting.cell.miss.line}
              </p>
            )
          : null}
        <div className="flex justify-between gap-2">
          {(data?.reactions ?? []).map(emoji => (
            <button key={emoji} type="button" aria-pressed={reacting?.cell.reactions.some(r => r.mine && r.emoji === emoji)} className="btn btn-ghost min-h-14 flex-1 text-3xl aria-pressed:bg-primary" onClick={() => react(emoji)}>{emoji}</button>
          ))}
        </div>
      </BottomSheet>
      <AnswersSheet day={data?.day ?? ''} index={data ? answersIndex : null} mates={!data || answersIndex === null ? undefined : matesByAnswer(data, answersIndex)} onClose={() => setAnswersIndex(null)} />
    </>
  )
}
