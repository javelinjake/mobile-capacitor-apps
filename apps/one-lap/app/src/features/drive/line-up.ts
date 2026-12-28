import type { ColourId, Pace, RaceLap, SentTrack, SteerChange, Trail } from '@ld/one-lap-core'
import type { Row } from '@/lib/race/standings'
import { MOST_GHOSTS, nextStar, pickGhosts, slowed, trailOf } from '@ld/one-lap-core'
import { starsWords, startWithCapital } from '@/lib/words'

/** A car on the road with you that is not there. */
export interface Ghost {
  id: string
  name: string
  /** `pace-car` is plain grey, which nobody can choose. */
  colour: ColourId | 'pace-car'
  hasGoldWing: boolean
  trail: Trail
}

/** The grey car, which gets round in exactly the time of the next star you have not got. */
export interface PaceCar extends Ghost {
  stars: number
}

export interface LineUp {
  /** Your best lap of this track, to race and to be told how far up or down on. */
  best: Trail | null
  mates: Ghost[]
  /** Null with three mates on the road, or with nothing left to win. */
  paceCar: PaceCar | null
  /** Who the figure on the clock compares you with: your best, or whoever there is before you have one. */
  against: Trail | null
}

const trails = new Map<string, Trail | null>()

/** Working out where a ghost goes takes a few thousandths of a second, so it is done once for each lap. */
function kept(key: string, work: () => Trail | null): Trail | null {
  if (!trails.has(key)) {
    if (trails.size > 60)
      trails.clear()
    trails.set(key, work())
  }
  return trails.get(key)!
}

function trail(track: SentTrack, who: string, { pace, steps, changes }: { pace: Pace, steps: number, changes: readonly SteerChange[] }) {
  return kept([track.id, pace, who, steps, changes.length].join(' '), () => trailOf(track, changes, pace))
}

/** Drives the quick robot's lap, slowed to the time of the next star. */
function paceCarFor(track: SentTrack, pace: Pace, best: number | null): PaceCar | null {
  const next = nextStar(best, track.stars[pace])
  const quick = next && trail(track, 'the quick robot', { pace, ...track.quick[pace] })
  const slow = quick && kept([track.id, pace, 'the pace car', next.steps].join(' '), () => slowed(quick, next.steps))
  return slow && { id: 'pace-car', name: startWithCapital(starsWords(next.stars)), colour: 'pace-car', hasGoldWing: false, trail: slow, stars: next.stars }
}

/**
 * Who is on the track: your own best, and up to three mates, starting with the one you tapped. With fewer than three, the
 * pace car is there too, so the road is never empty.
 */
export function lineUp(track: SentTrack, pace: Pace, rows: readonly Row[], best: RaceLap | null, rival: string | null): LineUp {
  const people = new Map(rows.map(row => [row.id, row]))
  const me = rows.find(row => row.isMe)?.id ?? ''
  const mates = pickGhosts(rows.map(row => row.lap), me, rival).flatMap((lap): Ghost[] => {
    const row = people.get(lap.userId)
    const found = row && trail(track, row.id, lap)
    return found ? [{ id: row.id, name: row.name, colour: row.colour, hasGoldWing: row.hasGoldWing, trail: found }] : []
  })
  const mine = best && trail(track, best.userId, best)
  const paceCar = mates.length < MOST_GHOSTS ? paceCarFor(track, pace, best?.steps ?? null) : null
  return { best: mine, mates, paceCar, against: mine ?? mates.find(mate => mate.id === rival)?.trail ?? paceCar?.trail ?? null }
}
