import type { DayPlan } from '../config'
import type { Venue } from '../rules/archive'
import type { Person, Wedding } from '../types'
import { addDays, dayKeyToNumber, weekday } from '@ld/utils/date/local-time'
import { GAME, WEEK } from '../config'
import { archiveId, VENUE_IDS, VENUES } from '../rules/archive'
import { makeWedding } from './make-wedding'

/** Nobody gets married twice in this many weddings running. */
const WEDDINGS_TO_REST = 3

/** What a day gets: small and gentle on Monday, large and hard on Sunday. */
export function planFor(day: string): DayPlan {
  return WEEK[weekday(day)]
}

/** Whoever was in the couple in the last few weddings. */
function restingAfter(weddings: readonly Wedding[]): Person[] {
  return weddings.slice(-WEDDINGS_TO_REST).flatMap(wedding => wedding.couple)
}

/** A wedding for every day from `first` to `last`. `byHand` ones are used for their own days. */
export function makeDailies(first: string, last: string, byHand: readonly Wedding[] = [], onEach?: (wedding: Wedding) => void): Wedding[] {
  const days = dayKeyToNumber(last) - dayKeyToNumber(first) + 1
  const weddings: Wedding[] = []
  for (let count = 0; count < days; count++) {
    const day = addDays(first, count)
    const wedding = byHand.find(written => written.id === day) ?? makeWedding(day, planFor(day), restingAfter(weddings))
    weddings.push(wedding)
    onEach?.(wedding)
  }
  return weddings
}

/** How hard each third of the archive is, at each venue: fewest and most rounds. The free ones come first, so they are gentle. */
const ARCHIVE_ROUNDS: Record<Venue, ReadonlyArray<readonly [number, number]>> = {
  registry: [[1, 1], [1, 2], [2, 99]],
  hall: [[1, 1], [2, 2], [2, 99]],
  hotel: [[1, 1], [2, 2], [3, 99]],
}

/** The archive: twenty weddings in each size, getting harder as they go. */
export function makeArchive(onEach?: (wedding: Wedding) => void): Wedding[] {
  const weddings: Wedding[] = []
  for (const venue of VENUE_IDS) {
    const rounds = ARCHIVE_ROUNDS[venue]
    for (let number = 1; number <= GAME.archivePerSize; number++) {
      const third = Math.floor((number - 1) * rounds.length / GAME.archivePerSize)
      const [fewestRounds, mostRounds] = rounds[third]
      const wedding = makeWedding(archiveId(venue, number), { seats: VENUES[venue].seats, fewestRounds, mostRounds }, restingAfter(weddings))
      weddings.push(wedding)
      onEach?.(wedding)
    }
  }
  return weddings
}
