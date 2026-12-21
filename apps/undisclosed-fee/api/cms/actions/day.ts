import type { AnswersResponse, ProfileUpdate, SummaryResponse } from '@ld/undisclosed-fee-core'
import type { DayResultDoc, SigningDoc } from '../quiz/play-store'
import { defineAction, findAll, serverNow } from '@ld/backend'
import { answerList, answersOpen, dayTotals, percentBeaten } from '@ld/undisclosed-fee-core'
import { hasBlockedWord } from '@ld/utils/string/word-filter'
import { refuse } from '../leagues/data'
import { loadQuiz, questionOf } from '../quiz/load'
import { findPast, readPast, settledPast, stillToPlay } from '../quiz/past-store'
import { currentResult, findResult, lockPlay, me, ownerOf, readDay, settleDay, signingViews } from '../quiz/play-store'
import { profileView } from '../quiz/today'

// After the five: the day summary, every valid answer to a question, "my answer should have counted", the people
// list for suggestions, and the player's profile.

const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const all = { depth: 0, pagination: false, overrideAccess: true } as const
const DAY = /^\d{4}-\d{2}-\d{2}$/

/** `POST /api/quiz/summary` `{ day? }`: the player's five, their total and how it compares with everyone today. */
export const summaryAction = defineAction({
  path: '/quiz/summary',
  ...reads,
  handler: async (ctx) => {
    await lockPlay(ctx)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const asked = typeof ctx.body.day === 'string' && DAY.test(ctx.body.day) ? ctx.body.day : null
    const result = asked ? await findResult(ctx, me(ctx), asked) : await currentResult(ctx, quiz.config, now)
    if (!result)
      throw refuse('not-started', 'You have not played that day.', 404)
    const stored = await settleDay(ctx, await readDay(ctx, result), quiz.config, now)
    const totals = dayTotals(stored.play, quiz.config)
    let beaten: number | null = null
    if (totals.finished) {
      const others = await findAll(ctx.payload, { collection: 'day-results', where: { and: [{ day: { equals: result.day } }, { finished: { equals: true } }, { owner: { not_equals: me(ctx) } }] }, depth: 0, overrideAccess: true, select: { totalSpend: true }, req: ctx.req })
      beaten = percentBeaten(totals.totalSpend, (others as unknown as DayResultDoc[]).map(doc => doc.totalSpend))
    }
    const body: SummaryResponse = { now, day: result.day, finished: totals.finished, signings: signingViews(stored, quiz), totalSpend: totals.totalSpend, panicBuys: totals.panicBuys, percentBeaten: beaten }
    return { body }
  },
})

/**
 * `POST /api/quiz/answers` `{ day, index }`: every valid answer to one of the day's questions with the fee it signs
 * for, which one the caller signed, and how many players signed each today. Only once the caller has finished that
 * day, or the day has closed: before that it would hand them the answers. A day played late as a past day opens the
 * same way once its five are done.
 */
export const answersAction = defineAction({
  path: '/quiz/answers',
  ...reads,
  handler: async (ctx) => {
    const { day, index } = ctx.body as { day?: unknown, index?: unknown }
    if (typeof day !== 'string' || !DAY.test(day) || typeof index !== 'number')
      throw refuse('bad-request', 'Send day and index.')
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const mine = await findResult(ctx, me(ctx), day)
    // With no real game that day, a past play of it opens its answers the same way, once all five are done.
    const pastDoc = mine ? undefined : await findPast(ctx, me(ctx), day)
    const past = pastDoc ? readPast(pastDoc) : null
    const pastPlay = past ? settledPast(past, quiz.config, now) : null
    if ((pastPlay && !dayTotals(pastPlay, quiz.config).finished) || !answersOpen(day, quiz.config, now, Boolean(mine?.finished)))
      throw refuse('locked', 'Play the day first.', 403)
    const questionId = (mine ? (Array.isArray(mine.questionIds) ? mine.questionIds as string[] : []) : past?.questionIds ?? [])[index]
    if (!questionId)
      throw refuse('bad-request', 'There is no such question.')
    // Content that repeats can put a past day's question in today's five: its answers wait until today is played.
    if (past && await stillToPlay(ctx, quiz, questionId, now))
      throw refuse('locked', 'Play today\'s five first.', 403)
    const question = questionOf(quiz, questionId)
    // Who signed what counts the players who played the day for real. A past play adds nothing to it.
    const found = await findAll(ctx.payload, { collection: 'signings', where: { and: [{ day: { equals: day } }, { questionId: { equals: questionId } }, { panic: { exists: false } }, { person: { exists: true } }] }, depth: 0, overrideAccess: true, select: { person: true, owner: true }, req: ctx.req })
    const picks = new Map<string, number>()
    const pastPick = pastPlay?.signings.find(signing => signing.index === index)
    let myPick: string | null = pastPick && pastPick.panic === null ? pastPick.personId : null
    for (const doc of found as unknown as SigningDoc[]) {
      if (!doc.person)
        continue
      picks.set(doc.person, (picks.get(doc.person) ?? 0) + 1)
      if (ownerOf(doc) === me(ctx))
        myPick = doc.person
    }
    const answers = answerList(question.answers, quiz.config, id => quiz.people.get(id)?.name ?? id)
      .map(answer => ({ ...answer, mine: answer.personId === myPick, pickedToday: picks.get(answer.personId) ?? 0 }))
    const body: AnswersResponse = { now, day, index, prompt: question.prompt, answers }
    return { body }
  },
})

/** `POST /api/quiz/report` `{ day, index, typed, why? }`: sends an answer to a person to check. */
export const reportAction = defineAction({
  path: '/quiz/report',
  rateLimit: { limit: 10, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const { day, index, typed, why } = ctx.body as { day?: unknown, index?: unknown, typed?: unknown, why?: unknown }
    if (typeof day !== 'string' || !DAY.test(day) || typeof index !== 'number' || typeof typed !== 'string' || !typed.trim())
      throw refuse('bad-request', 'Say which question and what you typed.')
    const result = await findResult(ctx, me(ctx), day)
    const questionId = (Array.isArray(result?.questionIds) ? result.questionIds as string[] : [])[index]
    if (!questionId)
      throw refuse('bad-request', 'You did not play that question.')
    await ctx.payload.create({
      collection: 'answer-reports',
      data: { owner: me(ctx), day, index, questionId, typed: typed.trim().slice(0, 80), why: typeof why === 'string' ? why.trim().slice(0, 500) : undefined, status: 'open' } as never,
      ...all,
      req: ctx.req,
    })
    return { status: 201, body: { received: true } }
  },
})

/** `POST /api/quiz/people` `{ version? }`: the suggestion pool. Nothing but `version` when the app's copy is current. */
export const peopleAction = defineAction({
  path: '/quiz/people',
  ...reads,
  handler: async (ctx) => {
    const quiz = await loadQuiz(ctx.payload)
    if (ctx.body.version === quiz.peopleVersion)
      return { body: { version: quiz.peopleVersion, people: null } }
    return { body: { version: quiz.peopleVersion, people: quiz.peopleList } }
  },
})

/** `POST /api/profile/get`. */
export const profileAction = defineAction({
  path: '/profile/get',
  ...reads,
  handler: async ctx => ({ body: await profileView(ctx, await loadQuiz(ctx.payload)) }),
})

/** `POST /api/profile/update` `{ name }`: the display name mates see. */
export const profileUpdateAction = defineAction({
  path: '/profile/update',
  rateLimit: { limit: 20, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const quiz = await loadQuiz(ctx.payload)
    const { name } = ctx.body as ProfileUpdate
    if (typeof name !== 'string')
      throw refuse('bad-request', 'Send a name.')
    const clean = name.replace(/\s+/g, ' ').trim()
    if (clean.length < 2 || clean.length > quiz.config.league.displayNameMaxLength)
      throw refuse('bad-name', `Pick a name of 2 to ${quiz.config.league.displayNameMaxLength} characters.`)
    if (hasBlockedWord(clean))
      throw refuse('bad-name', 'Pick a different name.')
    const found = await ctx.payload.find({ collection: 'profiles', where: { owner: { equals: me(ctx) } }, ...all, limit: 1, req: ctx.req })
    const profile = found.docs[0] as { id: number } | undefined
    if (profile)
      await ctx.payload.update({ collection: 'profiles', id: profile.id, data: { name: clean } as never, ...all, req: ctx.req })
    else
      await ctx.payload.create({ collection: 'profiles', data: { owner: me(ctx), name: clean } as never, ...all, req: ctx.req })
    return { body: await profileView(ctx, quiz) }
  },
})

export const dayActions = [summaryAction, answersAction, reportAction, peopleAction, profileAction, profileUpdateAction]
