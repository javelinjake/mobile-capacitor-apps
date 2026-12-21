import type { AnswerResponse, NextResponse } from '@ld/undisclosed-fee-core'
import { BottomActions, ScreenContent } from '@ld/mobile-ui'
import { countdownBeat } from '@ld/native'
import { useSecondTick, useServerNow } from '@ld/react-utils'
import { ErrorState, LoadingState, Ticker } from '@ld/ui'
import { formatFee } from '@ld/undisclosed-fee-core'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, Navigate } from 'react-router'
import { PastStrip } from '../../../components/game/PastStrip'
import { WindowHeader } from '../../../components/game/WindowHeader'
import { gameKeys, useToday } from '../../../hooks/use-game'
import { haptics } from '../../../lib/feedback/haptics'
import { howToPlay } from '../../../lib/feedback/seen'
import { errorCode as codeOf } from '../../../lib/game/errors'
import { gameApi } from '../../../lib/game/game-api'
import { dayLabel } from '../../../utils/day-label'
import { formatError } from '../../../utils/format-error'
import { HowToPlay } from './HowToPlay'
import { QuestionView, WARNING_MS } from './QuestionView'
import { SigningStamp } from './SigningStamp'

type Phase
  = | { kind: 'loading' }
    | { kind: 'question', served: NextResponse }
    | { kind: 'signed', answer: AnswerResponse }
    | { kind: 'done', to: string }
    | { kind: 'error', message: string }

/** The refusals that mean "this game is over": go to its result instead of showing an error. */
const OVER = ['day-finished', 'day-closed', 'past-finished', 'past-closed']

/**
 * Playing the five. The server serves one question at a time and starts its clock when it does; leaving and coming
 * back finds the same question with less time. A pick signs at once; running out of time signs a panic buy.
 *
 * With a `pastDay` it is that closed day's five, played late for nothing: the same clock and the same rules, kept
 * apart on the server, with a strip saying so the whole way through.
 */
export function PlayScreen({ pastDay }: { pastDay?: string }) {
  const client = useQueryClient()
  const { data: today, isPending: todayPending } = useToday()
  // The how-to-play cards come before a player's first question ever, however they got here (Today, an invite link).
  // Whether it is their first is known from Today; until that has loaded nothing is asked for.
  const [seen, markSeen] = howToPlay.useSeen()
  const intro = seen
    ? 'skip'
    : today
      ? (today.status === 'not-started' && today.profile.daysPlayed === 0 ? 'show' : 'skip')
      : (todayPending ? 'wait' : 'skip')
  const [phase, setPhase] = useState<Phase>({ kind: 'loading' })
  const [serverTime, setServerTime] = useState<number | null>(null)
  const now = useServerNow(serverTime, 250)
  const answering = useRef(false)
  const result = pastDay ? `/past/${pastDay}` : '/summary'

  const fetchNext = useCallback(() => {
    setPhase({ kind: 'loading' })
    ;(pastDay ? gameApi.pastNext(pastDay) : gameApi.next())
      .then((served) => {
        setServerTime(served.now)
        setPhase({ kind: 'question', served })
      })
      .catch((error) => {
        const code = codeOf(error) ?? ''
        if (OVER.includes(code))
          setPhase({ kind: 'done', to: result })
        // A day really played cannot be played late: its window is the real one.
        else if (code === 'past-played')
          setPhase({ kind: 'done', to: `/summary/${pastDay}` })
        else
          setPhase({ kind: 'error', message: formatError(error) })
      })
  }, [pastDay, result])

  // Asking for a question starts its clock on the server, so it waits until the cards are out of the way.
  useEffect(() => {
    if (intro === 'skip')
      fetchNext()
  }, [intro, fetchNext])

  // A null pick is the clock running out; `skipped` is the player choosing to let the intern sign.
  const sign = useCallback((personId: string | null, skipped = false) => {
    if (phase.kind !== 'question' || answering.current)
      return
    answering.current = true
    // The day the question was served for, not today's: a game started before midnight is answered after it.
    const { day, question } = phase.served
    const request = skipped ? { day, index: question.index, personId: null, skipped: true as const } : { day, index: question.index, personId }
    ;(pastDay ? gameApi.pastAnswer(request) : gameApi.answer(request))
      .then((answer) => {
        setServerTime(answer.now)
        setPhase({ kind: 'signed', answer })
        if (answer.signing.band === 'panic')
          haptics.buzz('error')
        else
          haptics.tick('heavy')
        void client.invalidateQueries({ queryKey: gameKeys.all })
      })
      .catch(error => setPhase({ kind: 'error', message: formatError(error) }))
      .finally(() => {
        answering.current = false
      })
  }, [phase, client, pastDay])

  const remaining = phase.kind === 'question' ? Math.max(0, phase.served.question.endsAt - now) : 0
  // The last ten seconds build from a light tick to a heavy one, so the end can be felt coming.
  useSecondTick(phase.kind === 'question' && !answering.current ? remaining : null, seconds => countdownBeat(haptics, seconds), WARNING_MS / 1000)
  useEffect(() => {
    if (phase.kind === 'question' && remaining === 0)
      sign(null)
  }, [phase.kind, remaining, sign])

  if (phase.kind === 'done')
    return <Navigate to={phase.to} replace />
  if (intro === 'show')
    return <HowToPlay doneLabel="Play" onDone={markSeen} />

  // "Latest" is today's news: it stays off a past day.
  const ticker = today?.latest.length && !pastDay ? <Ticker label="Latest" items={today.latest.map(line => line.toUpperCase())} /> : null

  return (
    <>
      {pastDay
        // No Home while answering: a stray tap would leave the question with its clock still running.
        ? <WindowHeader title={dayLabel(pastDay, 'short')} home={false} />
        : <WindowHeader title="Undisclosed Fee" home={false} closesAt={today?.closesAt} now={now} />}
      {pastDay ? <PastStrip /> : null}
      {/* Above the question, not under it: the bottom of the screen is the answer box's, next to the keyboard. */}
      {phase.kind === 'question' && ticker}
      <ScreenContent>
        <div className="-mx-4 flex min-h-full flex-col">
          {phase.kind === 'loading' ? <LoadingState message="Next question…" /> : null}
          {phase.kind === 'error'
            ? (
                <div className="flex flex-col gap-3 px-4">
                  <ErrorState title="That did not go through" body={phase.message} />
                  <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={fetchNext}>Try again</button>
                </div>
              )
            : null}
          {phase.kind === 'question'
            ? <QuestionView key={phase.served.question.index} question={phase.served.question} total={today?.questionsPerDay ?? 5} remainingMs={remaining} disabled={answering.current} onPick={sign} onSkip={() => sign(null, true)} />
            : null}
          {phase.kind === 'signed'
            ? (
                <div className="flex flex-col gap-6 pt-6">
                  <p className="ld-label px-4 text-base text-base-content/70">
                    {`Question ${phase.answer.signing.index + 1}: ${phase.answer.signing.prompt}`}
                  </p>
                  <SigningStamp answer={phase.answer} />
                </div>
              )
            : null}
        </div>
        {phase.kind === 'signed'
          ? (
              <BottomActions>
                <div className="flex items-baseline justify-between border-t-2 border-base-300 pt-2">
                  <span className="ld-label text-base text-base-content/70">{phase.answer.finished ? 'Total spend' : 'Your spend so far'}</span>
                  <span className="ld-display text-4xl">{formatFee(phase.answer.totalSpend)}</span>
                </div>
                {phase.answer.finished
                  ? <Link to={result} className="btn btn-primary ld-display min-h-14 text-2xl">See your window</Link>
                  : <button type="button" className="btn btn-primary ld-display min-h-14 text-2xl" onClick={fetchNext}>Next question</button>}
              </BottomActions>
            )
          : null}
      </ScreenContent>
      {phase.kind !== 'question' && ticker}
    </>
  )
}
