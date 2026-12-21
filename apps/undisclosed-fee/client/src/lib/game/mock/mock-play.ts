import type { DayPlay, DayTotals, LeagueToday, MissView, ProfileView, ServedQuestion, Signing, SigningView, Topic } from '@ld/undisclosed-fee-core'
import type { MockLeague, MockWorld } from './mock-world'
import { answerWindowMs, compareNames, dayTotals, describeMiss, gameDay, gameDeadline, missKey, openSigning, rankDay, settle } from '@ld/undisclosed-fee-core'
import { edition } from '../../../config/client'
import { mateById, matePlay, matePlayed, MATES } from './mock-mates'
import { config, now, people, questions, selfId } from './mock-world'

// The player's own games in the mock, and the views the api would answer: the same core rules the server runs.

export type StoredPlay = DayPlay & { questionIds: string[] }

/** The player's game for `day`, with anything the clock has closed timed out (and saved into `world`). */
export function myPlay(world: MockWorld, day: string): StoredPlay | undefined {
  const play = world.plays[day]
  if (!play)
    return undefined
  const settled = settle(play, now(), gameDeadline(day, config), config)
  if (settled !== play)
    world.plays[day] = { ...settled, questionIds: play.questionIds }
  return world.plays[day]
}

/** Today's game, or yesterday's while it is still inside its grace after midnight. */
export function currentPlay(world: MockWorld): StoredPlay | undefined {
  const at = now()
  const day = gameDay(at)
  const earlier = gameDay(at - config.finishGraceMinutes * 60_000)
  if (earlier !== day) {
    const late = myPlay(world, earlier)
    if (late && !dayTotals(late, config).finished && at <= gameDeadline(earlier, config))
      return late
  }
  return myPlay(world, day)
}

export function nameOf(userId: string, world: MockWorld): string {
  return userId === selfId() ? (world.name ?? 'You') : (mateById.get(userId)?.name ?? 'Mate')
}

/** Anyone's game for a day: the player's own, or a computer mate's once they have played. */
export function playOf(userId: string, day: string, world: MockWorld): StoredPlay | undefined {
  if (userId === selfId())
    return myPlay(world, day)
  const mate = mateById.get(userId)
  if (!mate || !matePlayed(mate, day, world))
    return undefined
  return { ...matePlay(mate, day), questionIds: [] }
}

export function totalsOf(userId: string, day: string, world: MockWorld): DayTotals | undefined {
  const play = playOf(userId, day, world)
  return play ? dayTotals(play, config) : undefined
}

/** The spends to compare a day's total with: the mates who played it, plus the spends a typical day produces. */
export function crowdSpends(day: string, world: MockWorld): number[] {
  const mates = MATES.flatMap((mate) => {
    const totals = totalsOf(mate.id, day, world)
    return totals?.finished ? [totals.totalSpend] : []
  })
  return [...mates, 62, 75, 88, 96, 104, 112, 127, 140, 165, 190]
}

export function dayTotalsMap(league: MockLeague, day: string, world: MockWorld): Map<string, DayTotals> {
  return new Map(league.members.flatMap(m => (totalsOf(m.userId, day, world) ? [[m.userId, totalsOf(m.userId, day, world)!] as const] : [])))
}

export function membersOf(league: MockLeague, world: MockWorld) {
  return league.members.map(m => ({ userId: m.userId, name: nameOf(m.userId, world) }))
}

export function served(play: StoredPlay, signing: Signing): ServedQuestion {
  const question = questions.get(play.questionIds[signing.index]!)!
  return { index: signing.index, prompt: question.prompt, topic: question.topic, answerType: question.answerType, servedAt: signing.servedAt, endsAt: signing.servedAt + answerWindowMs(config) }
}

export function current(play: StoredPlay | undefined): ServedQuestion | null {
  const open = play ? openSigning(play) : undefined
  return open && play ? served(play, open) : null
}

/**
 * The miss for one panic buy, as the api works it out: it may name another of the day's questions only once the
 * player has answered it, or once their day is done.
 */
export function missOf(owner: string, signing: Signing, play: StoredPlay): MissView | null {
  if (signing.panic === null)
    return null
  const finished = dayTotals(play, config).finished
  const namedQuestions = play.signings
    .filter(s => s.index !== signing.index && (finished || s.answeredAt !== null))
    .flatMap((s) => {
      const question = questions.get(play.questionIds[s.index]!)
      return question ? [{ index: s.index, question }] : []
    })
  return describeMiss({
    panic: signing.panic,
    person: signing.personId ? people.get(signing.personId) : null,
    question: questions.get(play.questionIds[signing.index]!),
    namedQuestions,
    config,
    roles: edition().roles,
    key: missKey(play.dayKey, owner, signing.index),
  })
}

export function viewOf(signing: Signing, play: StoredPlay): SigningView {
  const questionId = play.questionIds[signing.index]!
  const person = signing.personId ? people.get(signing.personId) : undefined
  const share = signing.share
  return {
    index: signing.index,
    prompt: questions.get(questionId)?.prompt ?? '',
    person: person ? { id: person.id, name: person.name } : null,
    band: signing.band ?? 'panic',
    fee: signing.fee ?? config.panicFee,
    sharePercent: share === null ? null : share * 100 < 1 ? Math.round(share * 1000) / 10 : Math.round(share * 100),
    panic: signing.panic,
    miss: missOf(selfId(), signing, play),
  }
}

export function viewsOf(play: StoredPlay | undefined): SigningView[] {
  return play ? play.signings.filter(s => s.answeredAt !== null).map(s => viewOf(s, play)) : []
}

export function leaguesToday(world: MockWorld): { leagues: LeagueToday[], latest: string[] } {
  const day = gameDay(now())
  const played = new Set<string>()
  const waiting = new Set<string>()
  const leagues = [...world.leagues].sort((a, b) => compareNames(a.name, b.name)).map((league) => {
    const table = rankDay(membersOf(league, world), dayTotalsMap(league, day, world))
    for (const entry of table.filter(e => e.userId !== selfId()))
      (entry.rank !== null ? played : waiting).add(entry.name)
    return {
      id: league.id,
      name: league.name,
      members: league.members.length,
      played: table.filter(e => e.rank !== null).length,
      playedFlags: table.map(e => e.rank !== null),
      myRank: table.find(e => e.userId === selfId())?.rank ?? null,
    }
  })
  const latest = [...[...played].map(n => `${n} has played`), ...[...waiting].filter(n => !played.has(n)).map(n => `${n} yet to play`)]
  return { leagues, latest }
}

export function profileOf(world: MockWorld): ProfileView {
  const finished = Object.values(world.plays).filter(play => dayTotals(play, config).finished)
  const spends = finished.map(play => dayTotals(play, config).totalSpend)
  const topics = new Map<Topic, { fees: number, questions: number }>()
  let freeTransfers = 0
  for (const play of finished) {
    for (const signing of play.signings) {
      if (signing.band === 'free')
        freeTransfers += 1
      const topic = questions.get(play.questionIds[signing.index]!)?.topic
      if (!topic || signing.fee === null)
        continue
      const entry = topics.get(topic) ?? { fees: 0, questions: 0 }
      topics.set(topic, { fees: entry.fees + signing.fee, questions: entry.questions + 1 })
    }
  }
  return {
    name: world.name,
    daysPlayed: finished.length,
    averageSpend: spends.length ? Math.round(spends.reduce((a, b) => a + b, 0) / spends.length) : null,
    bestDay: spends.length ? Math.min(...spends) : null,
    freeTransfers,
    topics: [...topics.entries()].map(([topic, e]) => ({ topic, averageFee: Math.round(e.fees / e.questions), questions: e.questions })).sort((a, b) => a.averageFee - b.averageFee),
  }
}
