import type { ActionContext } from '@ld/backend'
import type { DayPlay, GameConfig, PastDayEntry, Signing } from '@ld/undisclosed-fee-core'
import type { Where } from 'payload'
import type { LoadedQuiz } from './load'
import type { DayResultDoc, PlayedDay } from './play-store'
import { dayTotals, liveDays, pastDaysOpen, pastDayWindow, pastDeadline, settle } from '@ld/undisclosed-fee-core'
import { questionsForDay } from './load'
import { findResult, me } from './play-store'

// Reading and writing a past play: a closed day played late, which counts for nothing. It lives in its own
// collection, one row a game, so nothing that reads `day-results` or `signings` can ever count it. Every write path
// takes the player's play lock first, the same one the daily five takes.

export interface PastPlayDoc {
  id: number
  owner: number | { id: number }
  day: string
  questionIds: unknown
  signings?: unknown
  startedAt: string
  totalSpend: number
  panicBuys: number
  totalTimeMs: number
  answered: number
  finished: boolean
  finishedAt?: string | null
}

export interface StoredPast extends PlayedDay {
  result: PastPlayDoc
}

const read = { depth: 0, pagination: false, limit: 100, overrideAccess: true } as const
const write = { depth: 0, overrideAccess: true } as const
const iso = (at: number) => new Date(at).toISOString()
const numberOrNull = (value: unknown) => (typeof value === 'number' ? value : null)

/** The signings as stored, read back with nothing taken on trust: a row that is not a signing is left out. */
function toSignings(value: unknown): Signing[] {
  if (!Array.isArray(value))
    return []
  return value.flatMap((item): Signing[] => {
    if (typeof item !== 'object' || item === null)
      return []
    const row = item as Record<string, unknown>
    if (typeof row.index !== 'number' || typeof row.servedAt !== 'number')
      return []
    return [{
      index: row.index,
      servedAt: row.servedAt,
      answeredAt: numberOrNull(row.answeredAt),
      personId: typeof row.personId === 'string' ? row.personId : null,
      band: (typeof row.band === 'string' ? row.band : null) as Signing['band'],
      fee: numberOrNull(row.fee),
      share: numberOrNull(row.share),
      panic: row.panic === 'wrong' || row.panic === 'timeout' || row.panic === 'skip' ? row.panic : null,
    }]
  }).sort((a, b) => a.index - b.index)
}

export function readPast(result: PastPlayDoc): StoredPast {
  return {
    result,
    questionIds: Array.isArray(result.questionIds) ? result.questionIds as string[] : [],
    play: { dayKey: result.day, startedAt: Date.parse(result.startedAt), signings: toSignings(result.signings) },
  }
}

export async function findPast(ctx: ActionContext, owner: number, day: string): Promise<PastPlayDoc | undefined> {
  const found = await ctx.payload.find({ collection: 'past-plays', where: { and: [{ owner: { equals: owner } }, { day: { equals: day } }] }, ...read, limit: 1, req: ctx.req })
  return found.docs[0] as unknown as PastPlayDoc | undefined
}

/** The day's five as a past day plays them, or undefined when the content has none or one is missing. */
export function pastQuestions(quiz: LoadedQuiz, day: string): string[] | undefined {
  let ids: string[]
  try {
    ids = questionsForDay(quiz, day).slice(0, quiz.config.questionsPerDay)
  }
  catch {
    return undefined
  }
  return ids.length === quiz.config.questionsPerDay && ids.every(id => quiz.questions.has(id)) ? ids : undefined
}

export async function startPast(ctx: ActionContext, questionIds: string[], day: string, now: number): Promise<PastPlayDoc> {
  const created = await ctx.payload.create({
    collection: 'past-plays',
    data: { owner: me(ctx), day, questionIds, signings: [], startedAt: iso(now), totalSpend: 0, panicBuys: 0, totalTimeMs: 0, answered: 0, finished: false } as never,
    ...write,
    req: ctx.req,
  })
  return created as unknown as PastPlayDoc
}

/** Saves the game as it now stands, with its totals. Returns the stored game after. */
export async function savePast(ctx: ActionContext, stored: StoredPast, next: DayPlay, config: GameConfig, now: number): Promise<StoredPast> {
  const totals = dayTotals(next, config)
  const result = await ctx.payload.update({
    collection: 'past-plays',
    id: stored.result.id,
    data: {
      signings: next.signings,
      totalSpend: totals.totalSpend,
      panicBuys: totals.panicBuys,
      totalTimeMs: totals.totalTimeMs,
      answered: totals.answered,
      finished: totals.finished,
      ...(totals.finished && !stored.result.finished ? { finishedAt: iso(now) } : {}),
    } as never,
    ...write,
    req: ctx.req,
  }) as unknown as PastPlayDoc
  return { ...stored, result, play: next }
}

/** What the clock has closed, without saving it: an open question timed out, and the rest once the day has gone. */
export function settledPast(stored: StoredPast, config: GameConfig, now: number): DayPlay {
  return settle(stored.play, now, pastDeadline(stored.result.day, config), config)
}

/** Times out what the clock has closed, and saves it. */
export async function settlePast(ctx: ActionContext, stored: StoredPast, config: GameConfig, now: number): Promise<StoredPast> {
  const next = settledPast(stored, config, now)
  return next === stored.play ? stored : savePast(ctx, stored, next, config, now)
}

/**
 * Every day in the past-day window with what the caller can do with it (`pastDaysOpen`). Reads only: a past play
 * the clock has closed is settled in memory, not saved.
 */
export async function pastOffers(ctx: ActionContext, quiz: LoadedQuiz, now: number): Promise<PastDayEntry[]> {
  const days = pastDayWindow(now, quiz.config)
  if (days.length === 0)
    return []
  const mine: Where = { and: [{ owner: { equals: me(ctx) } }, { day: { in: days } }] }
  const [real, past] = await Promise.all([
    ctx.payload.find({ collection: 'day-results', where: mine, ...read, req: ctx.req }),
    ctx.payload.find({ collection: 'past-plays', where: mine, ...read, req: ctx.req }),
  ])
  return pastDaysOpen({
    now,
    config: quiz.config,
    questionsFor: day => pastQuestions(quiz, day),
    played: new Map((real.docs as unknown as DayResultDoc[]).map(doc => [doc.day, { totalSpend: doc.totalSpend }])),
    past: new Map((past.docs as unknown as PastPlayDoc[]).map((doc) => {
      const stored = readPast(doc)
      const totals = dayTotals(settledPast(stored, quiz.config, now), quiz.config)
      return [doc.day, { totalSpend: totals.totalSpend, finished: totals.finished, questionIds: stored.questionIds }]
    })),
  })
}

/**
 * Whether a question is in a game the caller could still play for real (today's, or yesterday's in its grace) and
 * has not finished. Its answers stay shut to them, whatever past day they met the question in.
 */
export async function stillToPlay(ctx: ActionContext, quiz: LoadedQuiz, questionId: string, now: number): Promise<boolean> {
  for (const day of liveDays(now, quiz.config)) {
    if (!(pastQuestions(quiz, day) ?? []).includes(questionId))
      continue
    const result = await findResult(ctx, me(ctx), day)
    const ids = Array.isArray(result?.questionIds) ? result.questionIds as string[] : null
    // A game already started is judged by the five it was started with.
    if (ids ? ids.includes(questionId) && !result!.finished : true)
      return true
  }
  return false
}
