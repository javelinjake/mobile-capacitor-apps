import type { ActionContext } from '@ld/backend'
import type { LeagueToday, ProfileView, ServedQuestion, Signing, Topic } from '@ld/undisclosed-fee-core'
import type { LoadedQuiz } from './load'
import type { DayResultDoc, SigningDoc, StoredDay } from './play-store'
import { findAll } from '@ld/backend'
import { answerWindowMs, compareNames, gameDay, openSigning, rankDay } from '@ld/undisclosed-fee-core'
import { leagueOf, leaguesByIds, membersOf, myMemberships, namesOf, totalsFor } from '../leagues/data'
import { questionOf } from './load'
import { me } from './play-store'

// The pieces of the Today screen that are not the player's own game: their leagues, the ticker and their stats.

export function servedQuestion(signing: Signing, stored: Pick<StoredDay, 'questionIds'>, quiz: LoadedQuiz): ServedQuestion {
  const question = questionOf(quiz, stored.questionIds[signing.index]!)
  return { index: signing.index, prompt: question.prompt, topic: question.topic, answerType: question.answerType, servedAt: signing.servedAt, endsAt: signing.servedAt + answerWindowMs(quiz.config) }
}

export function currentQuestion(stored: StoredDay | null, quiz: LoadedQuiz): ServedQuestion | null {
  const open = stored ? openSigning(stored.play) : undefined
  return open && stored ? servedQuestion(open, stored, quiz) : null
}

/** Each of the caller's leagues today, and the "Latest" ticker: who has played, then who is yet to. */
export async function leaguesToday(ctx: ActionContext, now: number): Promise<{ leagues: LeagueToday[], latest: string[] }> {
  const day = gameDay(now)
  const self = String(me(ctx))
  const leagues = await leaguesByIds(ctx, (await myMemberships(ctx)).map(leagueOf))
  const played = new Set<string>()
  const waiting = new Set<string>()
  const result: LeagueToday[] = []
  for (const league of leagues.sort((a, b) => compareNames(a.name, b.name))) {
    const members = await membersOf(ctx, league.id)
    const totals = await totalsFor(ctx, members.map(m => m.userId), [day])
    const today = new Map(members.flatMap((m) => {
      const t = totals.get(m.userId)?.get(day)
      return t ? [[m.userId, t] as const] : []
    }))
    const table = rankDay(members, today)
    for (const entry of table) {
      if (entry.userId === self)
        continue
      if (entry.rank !== null)
        played.add(entry.name)
      else
        waiting.add(entry.name)
    }
    result.push({
      id: String(league.id),
      name: league.name,
      members: members.length,
      played: table.filter(entry => entry.rank !== null).length,
      playedFlags: table.map(entry => entry.rank !== null),
      myRank: table.find(entry => entry.userId === self)?.rank ?? null,
    })
  }
  const latest = [...[...played].map(name => `${name} has played`), ...[...waiting].filter(name => !played.has(name)).map(name => `${name} yet to play`)]
  return { leagues: result, latest }
}

const all = { depth: 0, overrideAccess: true } as const

/** The player's name and stats across every day they have finished. */
export async function profileView(ctx: ActionContext, quiz: LoadedQuiz): Promise<ProfileView> {
  const owner = me(ctx)
  const [names, results, signings, profile] = await Promise.all([
    namesOf(ctx, [owner]),
    findAll(ctx.payload, { collection: 'day-results', where: { and: [{ owner: { equals: owner } }, { finished: { equals: true } }] }, ...all, req: ctx.req }),
    findAll(ctx.payload, { collection: 'signings', where: { owner: { equals: owner } }, ...all, req: ctx.req }),
    ctx.payload.find({ collection: 'profiles', where: { owner: { equals: owner } }, ...all, pagination: false, limit: 1, req: ctx.req }),
  ])
  const days = results as unknown as DayResultDoc[]
  const spends = days.map(day => day.totalSpend)
  const topics = new Map<Topic, { fees: number, questions: number }>()
  let freeTransfers = 0
  for (const signing of signings as unknown as SigningDoc[]) {
    if (signing.answeredAt === null || signing.answeredAt === undefined || signing.fee === null || signing.fee === undefined)
      continue
    if (signing.band === 'free')
      freeTransfers += 1
    const topic = quiz.questions.get(signing.questionId)?.topic
    if (!topic)
      continue
    const entry = topics.get(topic) ?? { fees: 0, questions: 0 }
    topics.set(topic, { fees: entry.fees + signing.fee, questions: entry.questions + 1 })
  }
  const hasName = Boolean((profile.docs[0] as { name?: string | null } | undefined)?.name)
  return {
    name: hasName ? names.get(owner)! : null,
    daysPlayed: days.length,
    averageSpend: spends.length ? Math.round(spends.reduce((a, b) => a + b, 0) / spends.length) : null,
    bestDay: spends.length ? Math.min(...spends) : null,
    freeTransfers,
    topics: [...topics.entries()]
      .map(([topic, entry]) => ({ topic, averageFee: Math.round(entry.fees / entry.questions), questions: entry.questions }))
      .sort((a, b) => a.averageFee - b.averageFee),
  }
}
