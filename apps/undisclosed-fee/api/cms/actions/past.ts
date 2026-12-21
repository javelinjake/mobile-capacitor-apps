import type { ActionContext } from '@ld/backend'
import type { AnswerResponse, NextResponse, PastDaysResponse, SummaryResponse } from '@ld/undisclosed-fee-core'
import type { LoadedQuiz } from '../quiz/load'
import type { StoredPast } from '../quiz/past-store'
import type { DayResultDoc } from '../quiz/play-store'
import { defineAction, findAll, serverNow } from '@ld/backend'
import { dayTotals, gameDay, nextIndex, openSigning, pastDaysShown, pastDeadline, percentBeaten, scoreAnswer, validShares } from '@ld/undisclosed-fee-core'
import { refuse } from '../leagues/data'
import { loadQuiz, questionOf } from '../quiz/load'
import { findPast, pastOffers, pastQuestions, readPast, savePast, settlePast, startPast } from '../quiz/past-store'
import { lockPlay, me, signingView, signingViews } from '../quiz/play-store'
import { servedQuestion } from '../quiz/today'

// Past days: a closed day played late, for nothing. The same five, the same clock and the same scoring as the daily
// five, written to `past-plays` and nowhere else: no table, profile, percentage, story, push or play time changes.
// The day comes from the client, so it is only ever looked up in the window the server worked out, never used in
// date arithmetic.

const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const plays = { rateLimit: { limit: 60, windowMs: 60_000 } }
const DAY = /^\d{4}-\d{2}-\d{2}$/

function askedDay(body: Record<string, unknown>): string {
  if (typeof body.day !== 'string' || !DAY.test(body.day))
    throw refuse('bad-request', 'Send the day.')
  return body.day
}

/**
 * The caller's past play of `day`, settled, or a new one. A new one starts only for a day in the window that the
 * caller never really played; a day whose questions are still being played is refused either way.
 */
async function begun(ctx: ActionContext, quiz: LoadedQuiz, day: string, now: number): Promise<StoredPast> {
  const offer = (await pastOffers(ctx, quiz, now)).find(entry => entry.day === day)
  const existing = await findPast(ctx, me(ctx), day)
  // A past day already started runs on until its deadline, even once it has left the list.
  const stored = existing ? await settlePast(ctx, readPast(existing), quiz.config, now) : null
  if (stored?.result.finished)
    throw refuse('past-finished', 'You have played that past day.')
  if (!stored && !offer)
    throw refuse('past-not-open', 'That day cannot be played.')
  if (offer?.status === 'played')
    throw refuse('past-played', 'You played that day. A day can be played once.')
  if (offer?.status === 'repeat')
    throw refuse('past-repeat', 'That day has questions still being played. Try another day.')
  if (stored)
    return stored
  const questionIds = offer?.status === 'open' ? pastQuestions(quiz, day) : undefined
  if (!questionIds)
    throw refuse('past-unavailable', 'There are no questions for that day.')
  return readPast(await startPast(ctx, questionIds, day, now))
}

/** `POST /api/quiz/past/list`: the closed days before today, newest first, and what the caller can do with each. */
export const pastListAction = defineAction({
  path: '/quiz/past/list',
  ...reads,
  handler: async (ctx) => {
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const body: PastDaysResponse = { now, day: gameDay(now), days: pastDaysShown(await pastOffers(ctx, quiz, now)) }
    return { body }
  },
})

/**
 * `POST /api/quiz/past/next` `{ day }`: the question to answer in a past day. The open one again if there is one,
 * else the next, whose clock starts now. Starts the past day on its first call: only a day in the window, never one
 * the caller really played, and never one whose questions are still being played.
 */
export const pastNextAction = defineAction({
  path: '/quiz/past/next',
  ...plays,
  handler: async (ctx) => {
    const day = askedDay(ctx.body)
    await lockPlay(ctx)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    let stored = await begun(ctx, quiz, day, now)
    const open = openSigning(stored.play)
    if (open)
      return { body: { now, day, question: servedQuestion(open, stored, quiz) } satisfies NextResponse }
    const index = nextIndex(stored.play, quiz.config)
    if (index === null)
      throw refuse('past-finished', 'You have played that past day.')
    if (now > pastDeadline(day, quiz.config))
      throw refuse('past-closed', 'That day has gone from the list.')
    const served = { index, servedAt: now, answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }
    stored = await savePast(ctx, stored, { ...stored.play, signings: [...stored.play.signings, served] }, quiz.config, now)
    return { body: { now, day, question: servedQuestion(served, stored, quiz) } satisfies NextResponse }
  },
})

/** `POST /api/quiz/past/answer` `{ day, index, personId }`: signs the pick in a past day, or gives up with null. */
export const pastAnswerAction = defineAction({
  path: '/quiz/past/answer',
  ...plays,
  handler: async (ctx) => {
    const { day, index, personId, skipped } = ctx.body as { day?: unknown, index?: unknown, personId?: unknown, skipped?: unknown }
    if (typeof day !== 'string' || !DAY.test(day) || typeof index !== 'number' || !(personId === null || typeof personId === 'string'))
      throw refuse('bad-answer', 'Send day, index and personId.')
    if (skipped !== undefined && (skipped !== true || personId !== null))
      throw refuse('bad-answer', 'A skip signs nobody: send personId null with skipped true.')
    await lockPlay(ctx)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    if (personId !== null && !quiz.people.has(personId))
      throw refuse('unknown-person', 'Pick a player from the suggestions.')
    const existing = await findPast(ctx, me(ctx), day)
    if (!existing)
      throw refuse('past-not-started', 'That past day has not started.', 404)
    let stored = await settlePast(ctx, readPast(existing), quiz.config, now)
    const signing = stored.play.signings.find(s => s.index === index)
    if (!signing)
      throw refuse('not-served', 'That question has not been asked yet.')
    if (signing.answeredAt === null) {
      const question = questionOf(quiz, stored.questionIds[index]!)
      const scored = scoreAnswer({ signing, personId, skipped: skipped === true, answeredAt: now, validShares: validShares(question), config: quiz.config })
      stored = await savePast(ctx, stored, { ...stored.play, signings: stored.play.signings.map(s => s.index === index ? scored : s) }, quiz.config, now)
    }
    // Answered already (another phone, or the clock ran out first): the signing as it stands.
    const final = stored.play.signings.find(s => s.index === index)!
    const body: AnswerResponse = { now, signing: signingView(final, stored, quiz), totalSpend: stored.result.totalSpend, finished: stored.result.finished }
    return { body }
  },
})

/**
 * `POST /api/quiz/past/summary` `{ day }`: the caller's past day, its total, and how it would have compared with
 * the players who played that day for real. They are not told and nothing of theirs changes.
 */
export const pastSummaryAction = defineAction({
  path: '/quiz/past/summary',
  ...reads,
  handler: async (ctx) => {
    const day = askedDay(ctx.body)
    await lockPlay(ctx)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const existing = await findPast(ctx, me(ctx), day)
    if (!existing)
      throw refuse('past-not-started', 'You have not played that past day.', 404)
    const stored = await settlePast(ctx, readPast(existing), quiz.config, now)
    const totals = dayTotals(stored.play, quiz.config)
    let beaten: number | null = null
    if (totals.finished) {
      const others = await findAll(ctx.payload, { collection: 'day-results', where: { and: [{ day: { equals: day } }, { finished: { equals: true } }, { owner: { not_equals: me(ctx) } }] }, depth: 0, overrideAccess: true, select: { totalSpend: true }, req: ctx.req })
      beaten = percentBeaten(totals.totalSpend, (others as unknown as DayResultDoc[]).map(doc => doc.totalSpend))
    }
    const body: SummaryResponse = { now, day, finished: totals.finished, signings: signingViews(stored, quiz), totalSpend: totals.totalSpend, panicBuys: totals.panicBuys, percentBeaten: beaten }
    return { body }
  },
})

export const pastActions = [pastListAction, pastNextAction, pastAnswerAction, pastSummaryAction]
