import type { ActionContext } from '@ld/backend'
import type { CardMember, DayTotals, NudgeResponse, RevealCell, RevealResponse, TableResponse, TableRow } from '@ld/undisclosed-fee-core'
import type { Member } from '../leagues/data'
import type { LoadedQuiz } from '../quiz/load'
import type { SigningDoc } from '../quiz/play-store'
import { defineAction, findAll, lockName, serverNow } from '@ld/backend'
import { answersOpen, dayCloses, daysLeftInWeek, dayWinners, fillGaps, gameDay, gameWeek, joinNames, jointBids, missKey, missView, rankDay, rankWeek, sayNames, storyCards, weekSoFar, winStreak } from '@ld/undisclosed-fee-core'
import { addDays } from '@ld/utils/date/local-time'
import { edition } from '../edition'
import { namesOf, refuse, requireLeague, totalsFor } from '../leagues/data'
import { loadQuiz } from '../quiz/load'
import { tell } from '../quiz/notify'
import { currentResult, findResult, me, missFor, ownerOf, toSigning } from '../quiz/play-store'
import { leagueSummaries } from './leagues'

// What a league shows: its tables, the deadline day reveal (only to members who have finished the day, or once it has
// closed), reactions, and the nudge.

const reads = { idempotent: false, rateLimit: { limit: 120, windowMs: 60_000 } }
const all = { depth: 0, pagination: false, overrideAccess: true } as const
const DAY = /^\d{4}-\d{2}-\d{2}$/
const STREAK_DAYS = 14

function dayMap(members: Member[], totals: Map<string, Map<string, DayTotals>>, day: string) {
  return new Map(members.flatMap(m => (totals.get(m.userId)?.get(day) ? [[m.userId, totals.get(m.userId)!.get(day)!] as const] : [])))
}

async function nudgedToday(ctx: ActionContext, day: string): Promise<Set<string>> {
  const found = await ctx.payload.find({ collection: 'nudges', where: { and: [{ owner: { equals: me(ctx) } }, { day: { equals: day } }] }, ...all, limit: 100, req: ctx.req })
  return new Set((found.docs as unknown as Array<{ recipient: number | { id: number } }>).map(doc => String(typeof doc.recipient === 'object' ? doc.recipient.id : doc.recipient)))
}

export const tableAction = defineAction({
  path: '/league/table',
  ...reads,
  handler: async (ctx) => {
    const { league, members } = await requireLeague(ctx, ctx.body.leagueId)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const day = gameDay(now)
    const view = ctx.body.view === 'week' ? 'week' : 'today'
    const self = String(me(ctx))
    const days = weekSoFar(day)
    const totals = await totalsFor(ctx, members.map(m => m.userId), view === 'week' ? days : [day])
    const today = dayMap(members, totals, day)
    const nudged = await nudgedToday(ctx, day)
    const canNudge = (userId: string) => userId !== self && !today.get(userId)?.finished && !nudged.has(userId)
    const rows: TableRow[] = view === 'today'
      ? rankDay(members, today).map(entry => ({ userId: entry.userId, name: entry.name, isMe: entry.userId === self, rank: entry.rank, spend: entry.spend, panicBuys: entry.panicBuys, played: entry.rank !== null, canNudge: canNudge(entry.userId) }))
      : rankWeek({ members, days, todayKey: day, results: totals, config: quiz.config }).map(entry => ({ userId: entry.userId, name: entry.name, isMe: entry.userId === self, rank: entry.rank, spend: entry.spend, panicBuys: entry.panicBuys, played: entry.todayCounted, daysMissed: entry.daysMissed, canNudge: canNudge(entry.userId) }))
    const summary = (await leagueSummaries(ctx, now)).find(s => s.id === String(league.id))!
    const body: TableResponse = {
      now,
      closesAt: dayCloses(day),
      league: summary,
      view,
      day,
      week: gameWeek(day),
      rows,
      members: members.map(m => ({ userId: m.userId, name: m.name, isMe: m.userId === self, isAdmin: m.role === 'admin' })),
    }
    return { body }
  },
})

async function storyFor(ctx: ActionContext, quiz: LoadedQuiz, members: Member[], finished: CardMember[], day: string, complete: boolean) {
  const history: string[] = []
  for (let key = complete ? day : addDays(day, -1), i = 0; i < STREAK_DAYS; i++, key = addDays(key, -1))
    history.push(key)
  const week = weekSoFar(day)
  const totals = await totalsFor(ctx, members.map(m => m.userId), [...new Set([...history, ...week])])
  const winners = history.map(key => dayWinners(rankDay(members, dayMap(members, totals, key))))
  const streaks = new Map(members.map(m => [m.userId, winStreak(m.userId, winners)]))
  let weekLeader
  if (week.length > 1) {
    const before = rankWeek({ members, days: week.slice(0, -1), todayKey: day, results: totals, config: quiz.config })[0]
    const after = rankWeek({ members, days: week, todayKey: day, results: totals, config: quiz.config })[0]
    weekLeader = { before: before?.userId ?? null, after: after?.userId ?? null, daysLeft: daysLeftInWeek(day) }
  }
  return storyCards({ finished, questionsPerDay: quiz.config.questionsPerDay, streaks, weekLeader, config: quiz.config })
}

export const revealAction = defineAction({
  path: '/league/reveal',
  ...reads,
  handler: async (ctx) => {
    const { league, members } = await requireLeague(ctx, ctx.body.leagueId)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const self = String(me(ctx))
    const day = typeof ctx.body.day === 'string' && DAY.test(ctx.body.day) ? ctx.body.day : ((await currentResult(ctx, quiz.config, now))?.day ?? gameDay(now))
    const mine = await findResult(ctx, me(ctx), day)
    const closed = answersOpen(day, quiz.config, now, false)
    const totals = await totalsFor(ctx, members.map(m => m.userId), [day])
    const today = dayMap(members, totals, day)
    const body: RevealResponse = {
      now,
      day,
      league: { id: String(league.id), name: league.name, members: members.length },
      unlocked: Boolean(mine?.finished) || closed,
      complete: closed || members.every(m => today.get(m.userId)?.finished),
      members: members.map(m => ({ userId: m.userId, name: m.name, isMe: m.userId === self, finished: Boolean(today.get(m.userId)?.finished), totalSpend: null })),
      questions: [],
      cards: [],
      reactions: quiz.config.reactions,
    }
    if (!body.unlocked)
      return { body }

    const finishedIds = members.filter(m => today.get(m.userId)?.finished).map(m => Number(m.userId))
    const [signings, reactions] = await Promise.all([
      finishedIds.length ? findAll(ctx.payload, { collection: 'signings', where: { and: [{ day: { equals: day } }, { owner: { in: finishedIds } }] }, depth: 0, overrideAccess: true, req: ctx.req }) : [],
      findAll(ctx.payload, { collection: 'reactions', where: { and: [{ league: { equals: league.id } }, { day: { equals: day } }] }, depth: 0, overrideAccess: true, req: ctx.req }),
    ])
    const docs = signings as unknown as SigningDoc[]
    const bySigning = new Map<number, Array<{ emoji: string, owner: string }>>()
    for (const reaction of reactions as unknown as Array<{ signing: number | { id: number }, emoji: string, owner: number | { id: number } }>) {
      const id = typeof reaction.signing === 'object' ? reaction.signing.id : reaction.signing
      bySigning.set(id, [...(bySigning.get(id) ?? []), { emoji: reaction.emoji, owner: String(ownerOf(reaction)) }])
    }
    const questionIds = [...new Set(docs.map(doc => `${doc.index}:${doc.questionId}`))].sort()
    const prompts = new Map(questionIds.map((entry) => {
      const [index, id] = entry.split(/:(.*)/s) as [string, string]
      return [Number(index), quiz.questions.get(id)?.prompt ?? '']
    }))
    // Every member here has finished, so a miss may name any of their questions.
    const namedBy = new Map<string, Map<number, string>>()
    for (const doc of docs)
      namedBy.set(String(ownerOf(doc)), (namedBy.get(String(ownerOf(doc))) ?? new Map()).set(doc.index, doc.questionId))
    const missOf = (doc: SigningDoc) => missFor({ day, owner: ownerOf(doc), index: doc.index, panic: doc.panic ?? null, personId: doc.person ?? null, questionId: doc.questionId, named: namedBy.get(String(ownerOf(doc))) ?? new Map() }, quiz)
    const names = new Map(members.map(m => [m.userId, m.name]))
    // How each answer is said beside the others to the same question: "Smith" and "Smith" are said in full.
    const said = new Map(Array.from({ length: quiz.config.questionsPerDay }, (_, index) => [index, sayNames(quiz.people, docs.filter(d => d.index === index).map(d => d.person), edition().roles)]))
    const sayOf = (index: number, personId: string | null | undefined) => (personId ? said.get(index)?.get(personId) : undefined)
    const cell = (doc: SigningDoc, joint: Map<string, string[]>): RevealCell => {
      const list = bySigning.get(doc.id) ?? []
      const counts = new Map<string, number>()
      for (const r of list)
        counts.set(r.emoji, (counts.get(r.emoji) ?? 0) + 1)
      return {
        personId: doc.person ?? null,
        name: sayOf(doc.index, doc.person) ?? 'No answer',
        fee: doc.fee ?? quiz.config.panicFee,
        band: (doc.band ?? 'panic') as RevealCell['band'],
        panic: doc.panic ?? null,
        miss: joint.has(String(ownerOf(doc)))
          ? missView('joint-bid', missKey(day, String(ownerOf(doc)), doc.index), quiz.config, { mates: joinNames(joint.get(String(ownerOf(doc)))!) }, edition().roles)
          : missOf(doc),
        reactions: [...counts.entries()].map(([emoji, count]) => ({ emoji, count, mine: list.some(r => r.emoji === emoji && r.owner === self) })),
        signingId: String(doc.id),
      }
    }
    for (let index = 0; index < quiz.config.questionsPerDay; index++) {
      const cells: Record<string, RevealCell | null> = {}
      for (const m of members)
        cells[m.userId] = null
      const answered = docs.filter(d => d.index === index)
      const joint = jointBids(answered.map(d => ({ userId: String(ownerOf(d)), name: names.get(String(ownerOf(d))) ?? '', personId: d.person ?? null, panic: d.panic ?? null })))
      for (const doc of answered)
        cells[String(ownerOf(doc))] = cell(doc, joint)
      body.questions.push({ index, prompt: prompts.get(index) ?? '', cells })
    }
    body.members = body.members.map(m => ({ ...m, totalSpend: today.get(m.userId)?.finished ? today.get(m.userId)!.totalSpend : null }))
    const finished: CardMember[] = members.filter(m => today.get(m.userId)?.finished).map(m => ({
      userId: m.userId,
      name: m.name,
      totalSpend: today.get(m.userId)!.totalSpend,
      signings: docs.filter(d => String(ownerOf(d)) === m.userId).map((d) => {
        const s = toSigning(d)
        const person = s.personId ? quiz.people.get(s.personId) : undefined
        return { index: s.index, personId: s.personId, personShort: sayOf(s.index, s.personId) ?? null, personName: person?.name ?? null, fee: s.fee ?? quiz.config.panicFee, band: s.band ?? 'panic', panic: s.panic, miss: missOf(d) }
      }),
    }))
    body.cards = await storyFor(ctx, quiz, members, finished, day, body.complete)
    return { body }
  },
})

/** `POST /api/league/react` `{ leagueId, signingId, emoji }`: one emoji per answer; the same again, or null, clears it. */
export const reactAction = defineAction({
  path: '/league/react',
  rateLimit: { limit: 120, windowMs: 60_000 },
  handler: async (ctx) => {
    const { league, members } = await requireLeague(ctx, ctx.body.leagueId)
    const quiz = await loadQuiz(ctx.payload)
    const now = serverNow(ctx.req)
    const emoji = ctx.body.emoji === null ? null : String(ctx.body.emoji)
    if (emoji !== null && !quiz.config.reactions.includes(emoji))
      throw refuse('bad-reaction', 'Pick one of the reactions.')
    const signingId = Number(ctx.body.signingId)
    const signing = Number.isInteger(signingId) ? await ctx.payload.findByID({ collection: 'signings', id: signingId, ...all, req: ctx.req, disableErrors: true }) as unknown as SigningDoc | null : null
    if (!signing || !members.some(m => m.userId === String(ownerOf(signing))))
      throw refuse('bad-signing', 'That answer is not in this league.', 404)
    const mine = await findResult(ctx, me(ctx), signing.day)
    if (!answersOpen(signing.day, quiz.config, now, Boolean(mine?.finished)))
      throw refuse('locked', 'Play the day first.', 403)
    const existing = await ctx.payload.find({ collection: 'reactions', where: { and: [{ owner: { equals: me(ctx) } }, { signing: { equals: signingId } }, { league: { equals: league.id } }] }, ...all, limit: 1, req: ctx.req })
    const current = existing.docs[0] as unknown as { id: number, emoji: string } | undefined
    if (current && (emoji === null || emoji === current.emoji))
      await ctx.payload.delete({ collection: 'reactions', id: current.id, overrideAccess: true, req: ctx.req })
    else if (current)
      await ctx.payload.update({ collection: 'reactions', id: current.id, data: { emoji } as never, ...all, req: ctx.req })
    else if (emoji !== null)
      await ctx.payload.create({ collection: 'reactions', data: { owner: me(ctx), league: league.id, signing: signingId, day: signing.day, emoji } as never, ...all, req: ctx.req })
    return { body: { ok: true } }
  },
})

/**
 * `POST /api/league/nudge` `{ leagueId, userId }`: a push to a mate yet to play, at once. One per mate per day, used
 * up only when it went out; quiet hours or their nudges switched off leave it to try later, and the caller is told
 * which. Outside the daily cap (`uncappedTypes`).
 */
export const nudgeAction = defineAction({
  path: '/league/nudge',
  rateLimit: { limit: 30, windowMs: 3_600_000 },
  handler: async (ctx) => {
    const { league, members } = await requireLeague(ctx, ctx.body.leagueId)
    const now = serverNow(ctx.req)
    const day = gameDay(now)
    const target = members.find(m => m.userId === String(ctx.body.userId))
    if (!target || target.userId === String(me(ctx)))
      throw refuse('bad-member', 'Pick a mate in this league.')
    const theirs = await findResult(ctx, Number(target.userId), day)
    if (theirs?.finished)
      throw refuse('already-played', `${target.name} has played today.`)
    // One nudge per mate per day: a double tap waits here for the first to commit, then finds it.
    await lockName(ctx.req, `uf:nudge:${me(ctx)}:${day}`)
    if ((await nudgedToday(ctx, day)).has(target.userId))
      throw refuse('already-nudged', `You have nudged ${target.name} today.`)
    const myName = (await namesOf(ctx, [me(ctx)])).get(me(ctx))!
    const sent = await tell(ctx.payload, { userId: target.userId, type: 'nudge', key: `nudge:${day}:${me(ctx)}`, body: fillGaps(edition().copy.push.nudge, { name: myName }), path: '/today' }, now)
    const outcome: NudgeResponse['outcome'] = !sent || sent.outcome === 'not-configured'
      ? 'unavailable'
      : sent.outcome === 'quiet'
        ? 'quiet'
        : sent.outcome === 'disabled'
          ? 'switched-off'
          : (sent.push?.sent ?? 0) > 0 ? 'delivered' : 'no-phone'
    // 'duplicate' (a retry of one that went) and 'cap' (never for an uncapped type) count as sent.
    const used = outcome === 'delivered' || outcome === 'no-phone'
    if (used) {
      await ctx.payload.create({ collection: 'nudges', data: { owner: me(ctx), recipient: Number(target.userId), league: league.id, day } as never, ...all, req: ctx.req })
    }
    const body: NudgeResponse = { nudged: used, outcome }
    return { body }
  },
})

export const leagueViewActions = [tableAction, revealAction, reactAction, nudgeAction]
