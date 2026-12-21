import type { AnswerRequest, AnswerResponse, NextResponse, PastDayEntry, PastDaysResponse, SummaryResponse } from '@ld/undisclosed-fee-core'
import type { StoredPlay } from './mock-play'
import type { MockWorld } from './mock-world'
import { dayTotals, gameDay, liveDays, nextIndex, openSigning, pastDaysOpen, pastDaysShown, pastDeadline, percentBeaten, scoreAnswer, settle, validShares } from '@ld/undisclosed-fee-core'
import { crowdSpends, myPlay, served, viewOf, viewsOf } from './mock-play'
import { config, MockRuleError, now, people, questionIdsFor, questions } from './mock-world'

// Past days in the mock: a closed day played late, for nothing. The same core rules as the api's `/quiz/past`
// actions, kept in `world.pastPlays` and nowhere else, so no table, profile or mate ever sees one.

const refuse = (code: string, message: string, status = 400) => new MockRuleError(message, status, code)

/** The player's past play of `day`, with anything the clock has closed timed out (and saved into `world`). */
export function pastPlay(world: MockWorld, day: string): StoredPlay | undefined {
  const play = world.pastPlays[day]
  if (!play)
    return undefined
  const settled = settle(play, now(), pastDeadline(day, config), config)
  if (settled !== play)
    world.pastPlays[day] = { ...settled, questionIds: play.questionIds }
  return world.pastPlays[day]
}

function offers(world: MockWorld): PastDayEntry[] {
  return pastDaysOpen({
    now: now(),
    config,
    questionsFor: questionIdsFor,
    played: new Map(Object.keys(world.plays).map(day => [day, { totalSpend: dayTotals(myPlay(world, day)!, config).totalSpend }])),
    past: new Map(Object.keys(world.pastPlays).map((day) => {
      const play = pastPlay(world, day)!
      const totals = dayTotals(play, config)
      return [day, { totalSpend: totals.totalSpend, finished: totals.finished, questionIds: play.questionIds }]
    })),
  })
}

/** The past play of `day`, or a new one: only for a day in the list that was never really played. */
function begun(world: MockWorld, day: string): StoredPlay {
  const offer = offers(world).find(entry => entry.day === day)
  const stored = pastPlay(world, day)
  if (stored && dayTotals(stored, config).finished)
    throw refuse('past-finished', 'You have played that past day.')
  if (!stored && !offer)
    throw refuse('past-not-open', 'That day cannot be played.')
  if (offer?.status === 'played')
    throw refuse('past-played', 'You played that day. A day can be played once.')
  if (offer?.status === 'repeat')
    throw refuse('past-repeat', 'That day has questions still being played. Try another day.')
  if (stored)
    return stored
  if (offer?.status !== 'open')
    throw refuse('past-unavailable', 'There are no questions for that day.')
  world.pastPlays[day] = { dayKey: day, startedAt: now(), signings: [], questionIds: questionIdsFor(day) }
  return world.pastPlays[day]
}

/**
 * Whether a question is in a game the player could still play for real (today's, or yesterday's in its grace) and has
 * not finished: its answers stay shut, whatever past day they met it in. The seed's questions come round every five
 * days.
 */
export function stillToPlay(world: MockWorld, questionId: string): boolean {
  return liveDays(now(), config).some((day) => {
    const real = myPlay(world, day)
    const ids = real?.questionIds ?? questionIdsFor(day)
    return ids.includes(questionId) && !(real && dayTotals(real, config).finished)
  })
}

export function pastDays(world: MockWorld): PastDaysResponse {
  return { now: now(), day: gameDay(now()), days: pastDaysShown(offers(world)) }
}

export function pastNext(world: MockWorld, day: string): NextResponse {
  const play = begun(world, day)
  const open = openSigning(play)
  if (open)
    return { now: now(), day, question: served(play, open) }
  const index = nextIndex(play, config)
  if (index === null)
    throw refuse('past-finished', 'You have played that past day.')
  if (now() > pastDeadline(day, config))
    throw refuse('past-closed', 'That day has gone from the list.')
  const signing = { index, servedAt: now(), answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }
  world.pastPlays[day] = { ...play, signings: [...play.signings, signing] }
  return { now: now(), day, question: served(world.pastPlays[day], signing) }
}

export function pastAnswer(world: MockWorld, request: AnswerRequest): AnswerResponse {
  if (request.skipped !== undefined && (request.skipped !== true || request.personId !== null))
    throw refuse('bad-answer', 'A skip signs nobody: send personId null with skipped true.')
  if (request.personId !== null && !people.has(request.personId))
    throw refuse('unknown-person', 'Pick a player from the suggestions.')
  const play = pastPlay(world, request.day)
  if (!play)
    throw refuse('past-not-started', 'That past day has not started.', 404)
  const signing = play.signings.find(s => s.index === request.index)
  if (!signing)
    throw refuse('not-served', 'That question has not been asked yet.')
  let next = play
  if (signing.answeredAt === null) {
    const question = questions.get(play.questionIds[request.index]!)!
    const scored = scoreAnswer({ signing, personId: request.personId, skipped: request.skipped === true, answeredAt: now(), validShares: validShares(question), config })
    next = { ...play, signings: play.signings.map(s => (s.index === request.index ? scored : s)) }
    world.pastPlays[request.day] = next
  }
  const totals = dayTotals(next, config)
  return { now: now(), signing: viewOf(next.signings.find(s => s.index === request.index)!, next), totalSpend: totals.totalSpend, finished: totals.finished }
}

export function pastSummary(world: MockWorld, day: string): SummaryResponse {
  const play = pastPlay(world, day)
  if (!play)
    throw refuse('past-not-started', 'You have not played that past day.', 404)
  const totals = dayTotals(play, config)
  return { now: now(), day, finished: totals.finished, signings: viewsOf(play), totalSpend: totals.totalSpend, panicBuys: totals.panicBuys, percentBeaten: totals.finished ? percentBeaten(totals.totalSpend, crowdSpends(day, world)) : null }
}
