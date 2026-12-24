import type { ColourId, RaceLap, SentTrack, Trail } from '@ld/one-lap-core'
import type { Row } from '@/lib/race/standings'
import { pickGhosts, trailOf } from '@ld/one-lap-core'

/** A car on the road with you that is not there. */
export interface Ghost {
  id: string
  name: string
  colour: ColourId
  hasGoldWing: boolean
  trail: Trail
}

export interface LineUp {
  /** Your best lap of this track, to race and to be told how far up or down on. */
  best: Trail | null
  mates: Ghost[]
  /** Who the figure on the clock compares you with. Null for nobody. */
  against: Trail | null
}

const trails = new Map<string, Trail | null>()

/** Working out where a ghost goes takes a few thousandths of a second, so it is done once for each lap. */
function trail(track: SentTrack, lap: Pick<RaceLap, 'userId' | 'pace' | 'steps' | 'changes'>): Trail | null {
  const key = [track.day, lap.pace, lap.userId, lap.steps, lap.changes.length].join(' ')
  if (!trails.has(key)) {
    if (trails.size > 60)
      trails.clear()
    trails.set(key, trailOf(track, lap.changes, lap.pace))
  }
  return trails.get(key)!
}

/** Who is on the track: your own best, and up to three mates, starting with the one you tapped. */
export function lineUp(track: SentTrack, rows: readonly Row[], best: RaceLap | null, rival: string | null): LineUp {
  const people = new Map(rows.map(row => [row.id, row]))
  const me = rows.find(row => row.isMe)?.id ?? ''
  const mates = pickGhosts(rows.map(row => row.lap), me, rival).flatMap((lap): Ghost[] => {
    const row = people.get(lap.userId)
    const found = row && trail(track, lap)
    return found ? [{ id: row.id, name: row.name, colour: row.colour, hasGoldWing: row.hasGoldWing, trail: found }] : []
  })
  const mine = best && trail(track, best)
  return { best: mine, mates, against: mine ?? mates.find(mate => mate.id === rival)?.trail ?? null }
}
