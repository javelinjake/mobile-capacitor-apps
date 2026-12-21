import type { ActionContext } from '@ld/backend'
import type { DayPlay, DayTotals, GameConfig, MissView, PanicReason, Signing, SigningView } from '@ld/undisclosed-fee-core'
import type { LoadedQuiz } from './load'
import { lockName } from '@ld/backend'
import { dayTotals, describeMiss, gameDay, gameDeadline, missKey, settle } from '@ld/undisclosed-fee-core'
import { edition } from '../edition'
import { questionOf, questionsForDay } from './load'

// Reading and writing one player's day. Every write path takes the player's play lock first, so two phones answering
// at once are applied one after the other.

export interface DayResultDoc {
  id: number
  owner: number | { id: number }
  day: string
  questionIds: unknown
  startedAt: string
  totalSpend: number
  panicBuys: number
  totalTimeMs: number
  answered: number
  finished: boolean
  finishedAt?: string | null
}

export interface SigningDoc {
  id: number
  owner: number | { id: number }
  day: string
  index: number
  questionId: string
  servedAt: string
  answeredAt?: string | null
  person?: string | null
  band?: string | null
  fee?: number | null
  share?: number | null
  panic?: 'wrong' | 'timeout' | 'skip' | null
}

export interface StoredDay {
  result: DayResultDoc
  questionIds: string[]
  play: DayPlay
  docs: Map<number, SigningDoc>
}

/** What showing a game needs: a real day (`StoredDay`) or a past play, wherever it is stored. */
export interface PlayedDay {
  result: Pick<DayResultDoc, 'day' | 'owner' | 'finished'>
  questionIds: string[]
  play: DayPlay
}

/** The most rows one read here returns. Each is one player's day (five signings, one result): the cap only stops a runaway read. */
const DAY_READ_CAP = 1000
const all = { depth: 0, pagination: false, limit: DAY_READ_CAP, overrideAccess: true } as const
const write = { depth: 0, overrideAccess: true } as const
const time = (iso: string | null | undefined) => (iso ? Date.parse(iso) : null)
const iso = (at: number) => new Date(at).toISOString()

export const ownerOf = (doc: { owner: number | { id: number } }) => (typeof doc.owner === 'object' ? doc.owner.id : doc.owner)
export const me = (ctx: ActionContext) => Number(ctx.user.id)

export async function lockPlay(ctx: ActionContext) {
  await lockName(ctx.req, `uf:play:${me(ctx)}`)
}

export function toSigning(doc: SigningDoc): Signing {
  return {
    index: doc.index,
    servedAt: Date.parse(doc.servedAt),
    answeredAt: time(doc.answeredAt),
    personId: doc.person ?? null,
    band: (doc.band ?? null) as Signing['band'],
    fee: doc.fee ?? null,
    share: doc.share ?? null,
    panic: doc.panic ?? null,
  }
}

export function totalsOf(result: Pick<DayResultDoc, 'totalSpend' | 'panicBuys' | 'totalTimeMs' | 'answered' | 'finished'>): DayTotals {
  return { totalSpend: result.totalSpend, panicBuys: result.panicBuys, totalTimeMs: result.totalTimeMs, answered: result.answered, finished: result.finished }
}

export async function findResult(ctx: ActionContext, owner: number, day: string): Promise<DayResultDoc | undefined> {
  const found = await ctx.payload.find({ collection: 'day-results', where: { and: [{ owner: { equals: owner } }, { day: { equals: day } }] }, ...all, limit: 1, req: ctx.req })
  return found.docs[0] as unknown as DayResultDoc | undefined
}

export async function readDay(ctx: ActionContext, result: DayResultDoc): Promise<StoredDay> {
  const found = await ctx.payload.find({ collection: 'signings', where: { and: [{ owner: { equals: ownerOf(result) } }, { day: { equals: result.day } }] }, ...all, sort: 'index', req: ctx.req })
  const docs = new Map((found.docs as unknown as SigningDoc[]).map(doc => [doc.index, doc]))
  return {
    result,
    questionIds: Array.isArray(result.questionIds) ? result.questionIds as string[] : [],
    play: { dayKey: result.day, startedAt: Date.parse(result.startedAt), signings: [...docs.values()].map(toSigning) },
    docs,
  }
}

/**
 * The game the player is on: today's, or yesterday's while it is still inside its grace after midnight (a game
 * started before midnight counts for the day it started). Undefined when today's has not started.
 */
export async function currentResult(ctx: ActionContext, config: GameConfig, now: number): Promise<DayResultDoc | undefined> {
  const today = gameDay(now)
  const earlier = gameDay(now - config.finishGraceMinutes * 60_000)
  if (earlier !== today) {
    const late = await findResult(ctx, me(ctx), earlier)
    if (late && !late.finished && now <= gameDeadline(earlier, config))
      return late
  }
  return findResult(ctx, me(ctx), today)
}

export async function startDay(ctx: ActionContext, quiz: LoadedQuiz, day: string, now: number): Promise<DayResultDoc> {
  const questionIds = questionsForDay(quiz, day).slice(0, quiz.config.questionsPerDay)
  const created = await ctx.payload.create({
    collection: 'day-results',
    data: { owner: me(ctx), day, questionIds, startedAt: iso(now), totalSpend: 0, panicBuys: 0, totalTimeMs: 0, answered: 0, finished: false } as never,
    ...write,
    req: ctx.req,
  })
  return created as unknown as DayResultDoc
}

/** Saves every signing that is new or changed in `next`, and the day's totals. Returns the stored day after. */
export async function saveDay(ctx: ActionContext, stored: StoredDay, next: DayPlay, config: GameConfig, now: number): Promise<StoredDay> {
  const owner = ownerOf(stored.result)
  const docs = new Map(stored.docs)
  for (const signing of next.signings) {
    const before = docs.get(signing.index)
    const data = {
      answeredAt: signing.answeredAt === null ? null : iso(signing.answeredAt),
      person: signing.personId,
      band: signing.band,
      fee: signing.fee,
      share: signing.share,
      panic: signing.panic,
    }
    if (!before) {
      const created = await ctx.payload.create({
        collection: 'signings',
        data: { owner, day: stored.result.day, index: signing.index, questionId: stored.questionIds[signing.index]!, servedAt: iso(signing.servedAt), ...data } as never,
        ...write,
        req: ctx.req,
      })
      docs.set(signing.index, created as unknown as SigningDoc)
    }
    else if ((before.answeredAt ?? null) !== data.answeredAt || (before.person ?? null) !== data.person || (before.fee ?? null) !== data.fee) {
      const updated = await ctx.payload.update({ collection: 'signings', id: before.id, data: data as never, ...write, req: ctx.req })
      docs.set(signing.index, updated as unknown as SigningDoc)
    }
  }
  const totals = dayTotals(next, config)
  let result = stored.result
  if (totals.answered !== result.answered || totals.totalSpend !== result.totalSpend || totals.finished !== result.finished) {
    result = await ctx.payload.update({
      collection: 'day-results',
      id: result.id,
      data: { totalSpend: totals.totalSpend, panicBuys: totals.panicBuys, totalTimeMs: totals.totalTimeMs, answered: totals.answered, finished: totals.finished, ...(totals.finished && !result.finished ? { finishedAt: iso(now) } : {}) } as never,
      ...write,
      req: ctx.req,
    }) as unknown as DayResultDoc
  }
  return { ...stored, result, play: next, docs }
}

/** Times out what the clock has closed, and saves it. */
export async function settleDay(ctx: ActionContext, stored: StoredDay, config: GameConfig, now: number): Promise<StoredDay> {
  const next = settle(stored.play, now, gameDeadline(stored.result.day, config), config)
  return next === stored.play ? stored : saveDay(ctx, stored, next, config, now)
}

type Id = number | string

/**
 * The miss for one panic buy. `named` maps the day's other questions that may be named to whoever is looking (index
 * to question id): only ones the player has answered, or all of them once their day is over.
 */
export function missFor(input: { day: string, owner: Id, index: number, panic: PanicReason | null, personId: string | null, questionId: string, named: ReadonlyMap<number, string> }, quiz: LoadedQuiz): MissView | null {
  if (input.panic === null)
    return null
  const namedQuestions = [...input.named.entries()]
    .filter(([index]) => index !== input.index)
    .flatMap(([index, id]) => {
      const question = quiz.questions.get(id)
      return question ? [{ index, question }] : []
    })
  return describeMiss({
    panic: input.panic,
    person: input.personId ? quiz.people.get(input.personId) : null,
    question: quiz.questions.get(input.questionId),
    namedQuestions,
    config: quiz.config,
    roles: edition().roles,
    key: missKey(input.day, String(input.owner), input.index),
  })
}

/** Which of a player's questions a miss may name: all of them once the day is done, else the ones answered. */
export function namedQuestions(stored: PlayedDay): Map<number, string> {
  return new Map(stored.play.signings
    .filter(signing => stored.result.finished || signing.answeredAt !== null)
    .map(signing => [signing.index, stored.questionIds[signing.index]!]))
}

export function signingView(signing: Signing, stored: PlayedDay, quiz: LoadedQuiz): SigningView {
  const questionId = stored.questionIds[signing.index]!
  const person = signing.personId ? quiz.people.get(signing.personId) : undefined
  return {
    index: signing.index,
    prompt: questionOf(quiz, questionId).prompt,
    person: person ? { id: person.id, name: person.name } : null,
    band: signing.band ?? 'panic',
    fee: signing.fee ?? quiz.config.panicFee,
    sharePercent: signing.share === null ? null : Math.max(signing.share * 100 < 1 ? Math.round(signing.share * 1000) / 10 : Math.round(signing.share * 100), 0),
    panic: signing.panic,
    miss: missFor({ day: stored.result.day, owner: ownerOf(stored.result), index: signing.index, panic: signing.panic, personId: signing.personId, questionId, named: namedQuestions(stored) }, quiz),
  }
}

/** The answered signings of a day as the app shows them. */
export function signingViews(stored: PlayedDay, quiz: LoadedQuiz): SigningView[] {
  return stored.play.signings
    .filter(signing => signing.answeredAt !== null)
    .map(signing => signingView(signing, stored, quiz))
}
