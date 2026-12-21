import type { ActionContext } from '@ld/backend'
import type { AnswerResponse, NextResponse, TodayResponse } from '@ld/undisclosed-fee-core'
import type { LoadedQuiz } from '../quiz/load'
import type { StoredDay } from '../quiz/play-store'
import { defineAction, serverNow } from '@ld/backend'
import { dayCloses, dayTotals, gameDay, gameDeadline, nextIndex, openSigning, scoreAnswer, validShares } from '@ld/undisclosed-fee-core'
import { localMinutes, UK_CLOCK } from '@ld/utils/date/local-time'
import { refuse } from '../leagues/data'
import { loadQuiz, questionOf } from '../quiz/load'
import { afterFinish } from '../quiz/notify'
import { currentResult, findResult, lockPlay, me, readDay, saveDay, settleDay, signingView, signingViews, startDay } from '../quiz/play-store'
import { currentQuestion, leaguesToday, profileView, servedQuestion } from '../quiz/today'

// The daily five. The server serves one question at a time, starts its clock when it serves it, and scores the answer
// against answers the app never sees. Every write takes the player's play lock.

const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const plays = { rateLimit: { limit: 60, windowMs: 60_000 } }

interface Begun { quiz: LoadedQuiz, now: number }

async function begin(ctx: ActionContext): Promise<Begun> {
  await lockPlay(ctx)
  return { quiz: await loadQuiz(ctx.payload), now: serverNow(ctx.req) }
}

async function current(ctx: ActionContext, { quiz, now }: Begun): Promise<StoredDay | null> {
  const result = await currentResult(ctx, quiz.config, now)
  return result ? settleDay(ctx, await readDay(ctx, result), quiz.config, now) : null
}

/** `POST /api/quiz/today`: everything the Today screen needs. */
export const todayAction = defineAction({
  path: '/quiz/today',
  ...reads,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const { quiz, now } = begun
    const stored = await current(ctx, begun)
    const day = stored?.result.day ?? gameDay(now)
    const totals = stored ? dayTotals(stored.play, quiz.config) : null
    const { leagues, latest } = await leaguesToday(ctx, now)
    const body: TodayResponse = {
      now,
      day,
      closesAt: dayCloses(day),
      status: !stored ? 'not-started' : totals!.finished ? 'finished' : 'in-progress',
      questionsPerDay: quiz.config.questionsPerDay,
      current: currentQuestion(stored, quiz),
      signings: stored ? signingViews(stored, quiz) : [],
      totalSpend: totals?.totalSpend ?? 0,
      leagues,
      latest,
      profile: await profileView(ctx, quiz),
    }
    return { body }
  },
})

async function rememberPlayTime(ctx: ActionContext, now: number) {
  const found = await ctx.payload.find({ collection: 'profiles', where: { owner: { equals: me(ctx) } }, depth: 0, limit: 1, overrideAccess: true, req: ctx.req })
  const minute = localMinutes(now, UK_CLOCK)
  const profile = found.docs[0] as { id: number, usualPlayMinute?: number | null } | undefined
  if (!profile) {
    await ctx.payload.create({ collection: 'profiles', data: { owner: me(ctx), usualPlayMinute: minute } as never, depth: 0, overrideAccess: true, req: ctx.req })
    return
  }
  const usual = profile.usualPlayMinute ?? minute
  await ctx.payload.update({ collection: 'profiles', id: profile.id, data: { usualPlayMinute: Math.round(usual * 0.7 + minute * 0.3) } as never, depth: 0, overrideAccess: true, req: ctx.req })
}

/**
 * `POST /api/quiz/next`: the question to answer. The open one again if there is one (the app was closed mid-question:
 * its clock kept running), else the next, whose clock starts now. Starts the day on its first call.
 */
export const nextAction = defineAction({
  path: '/quiz/next',
  ...plays,
  handler: async (ctx) => {
    const begun = await begin(ctx)
    const { quiz, now } = begun
    let stored = await current(ctx, begun)
    if (!stored) {
      stored = await readDay(ctx, await startDay(ctx, quiz, gameDay(now), now))
      await rememberPlayTime(ctx, now)
    }
    const open = openSigning(stored.play)
    if (open)
      return { body: { now, day: stored.result.day, question: servedQuestion(open, stored, quiz) } satisfies NextResponse }
    const index = nextIndex(stored.play, quiz.config)
    if (index === null)
      throw refuse('day-finished', 'You have played today\'s five. Come back after midnight.')
    if (now > gameDeadline(stored.result.day, quiz.config))
      throw refuse('day-closed', 'The window has shut on that game.')
    const served = { index, servedAt: now, answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }
    stored = await saveDay(ctx, stored, { ...stored.play, signings: [...stored.play.signings, served] }, quiz.config, now)
    return { body: { now, day: stored.result.day, question: servedQuestion(served, stored, quiz) } satisfies NextResponse }
  },
})

/**
 * `POST /api/quiz/answer` `{ day, index, personId, skipped? }`: signs the pick. `personId: null` with `skipped: true`
 * is a skip ("let the intern sign"); without it, giving up, scored as the clock running out.
 */
export const answerAction = defineAction({
  path: '/quiz/answer',
  ...plays,
  handler: async (ctx) => {
    const { day, index, personId, skipped } = ctx.body as { day?: unknown, index?: unknown, personId?: unknown, skipped?: unknown }
    if (typeof day !== 'string' || typeof index !== 'number' || !(personId === null || typeof personId === 'string'))
      throw refuse('bad-answer', 'Send day, index and personId.')
    if (skipped !== undefined && (skipped !== true || personId !== null))
      throw refuse('bad-answer', 'A skip signs nobody: send personId null with skipped true.')
    const { quiz, now } = await begin(ctx)
    if (personId !== null && !quiz.people.has(personId))
      throw refuse('unknown-person', 'Pick a player from the suggestions.')
    const result = await findResult(ctx, me(ctx), day)
    if (!result)
      throw refuse('not-started', 'That game has not started.')
    let stored = await settleDay(ctx, await readDay(ctx, result), quiz.config, now)
    const signing = stored.play.signings.find(s => s.index === index)
    if (!signing)
      throw refuse('not-served', 'That question has not been asked yet.')
    if (signing.answeredAt === null) {
      const question = questionOf(quiz, stored.questionIds[index]!)
      const scored = scoreAnswer({ signing, personId, skipped: skipped === true, answeredAt: now, validShares: validShares(question), config: quiz.config })
      stored = await saveDay(ctx, stored, { ...stored.play, signings: stored.play.signings.map(s => s.index === index ? scored : s) }, quiz.config, now)
      if (stored.result.finished) {
        const { totalSpend } = stored.result
        const { signings } = stored.play
        ctx.afterCommit(() => afterFinish(ctx, { day, totalSpend, signings, now }))
      }
    }
    // Answered already (another phone, or the clock ran out first): the signing as it stands.
    const final = stored.play.signings.find(s => s.index === index)!
    const body: AnswerResponse = { now, signing: signingView(final, stored, quiz), totalSpend: stored.result.totalSpend, finished: stored.result.finished }
    return { body }
  },
})

export const quizActions = [todayAction, nextAction, answerAction]
