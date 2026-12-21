import type { DayPlay, Signing } from '@ld/undisclosed-fee-core'
import type { MockWorld } from './mock-world'
import { dayCloses, scoreAnswer, validShares } from '@ld/undisclosed-fee-core'
import { dayStart, localMinutes, UK_CLOCK } from '@ld/utils/date/local-time'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import { config, now, people, questionIdsFor, questions } from './mock-world'

// Computer league-mates for the mock, so the offline playtest build has a table, a reveal and story cards. Each mate
// plays at their own time of day with their own knack for rare answers, the same way every time for a given day.

export interface Mate {
  id: string
  name: string
  /** Chance of a valid answer. */
  skill: number
  /** How far they lean to rare answers: 0 says the obvious, 1 goes deep. */
  depth: number
  /** UK minutes after midnight they play. */
  playsAt: number
}

export const MATES: Mate[] = [
  { id: 'mate:rich', name: 'Rich', skill: 0.85, depth: 0.55, playsAt: 7 * 60 + 30 },
  { id: 'mate:tom', name: 'Tom', skill: 0.5, depth: 0.2, playsAt: 12 * 60 + 15 },
  { id: 'mate:adam', name: 'Adam', skill: 0.7, depth: 0.85, playsAt: 18 * 60 + 40 },
  { id: 'mate:priya', name: 'Priya', skill: 0.8, depth: 0.7, playsAt: 9 * 60 + 10 },
  { id: 'mate:sam', name: 'Sam', skill: 0.6, depth: 0.4, playsAt: 21 * 60 },
]

export const mateById = new Map(MATES.map(mate => [mate.id, mate]))

/** Whether a mate has played `day` by now. */
export function matePlayed(mate: Mate, day: string, world: MockWorld): boolean {
  const at = now()
  if (at >= dayCloses(day))
    return true
  if (at < dayStart(day, UK_CLOCK))
    return false
  return world.matesNow.includes(day) || localMinutes(at, UK_CLOCK) >= mate.playsAt
}

/** A mate's game for a day: the same answers every time it is asked for. */
export function matePlay(mate: Mate, day: string): DayPlay {
  const rng = createRng(hashSeed(mate.id, day))
  // Read here, not as the module loads: the seed arrives after the mock's modules do.
  const pool = [...people.keys()]
  const start = dayStart(day, UK_CLOCK) + mate.playsAt * 60_000
  const signings: Signing[] = questionIdsFor(day).map((id, index) => {
    const question = questions.get(id)!
    const servedAt = start + index * 45_000
    const blank: Signing = { index, servedAt, answeredAt: null, personId: null, band: null, fee: null, share: null, panic: null }
    const roll = rng.next()
    let personId: string | null = null
    if (roll < mate.skill) {
      // Common answers are likelier, less so for a mate who goes deep.
      const weights = question.answers.map(answer => answer.share ** (1 - mate.depth * 0.9))
      personId = question.answers[rng.weighted(weights)]!.person
    }
    else if (roll < mate.skill + (1 - mate.skill) * 0.6) {
      personId = rng.pick(pool)
    }
    const seconds = rng.int(4, personId ? 24 : 30)
    const answeredAt = servedAt + seconds * 1000
    // A mate with no answer who gives up early lets the intern sign; one who sits it out runs out of time.
    return scoreAnswer({ signing: blank, personId, skipped: personId === null && seconds < 15, answeredAt, validShares: validShares(question), config })
  })
  return { dayKey: day, startedAt: start, signings }
}
