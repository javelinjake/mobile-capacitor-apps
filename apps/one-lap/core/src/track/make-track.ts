import type { Point } from '../types'
import type { Curve } from './loop'
import { createRng } from '@ld/utils/random/rng'
import { bendAt, GAP, smoothLoop } from './loop'

export interface TrackKind {
  /** The field it is laid out in. */
  field: number
  /** Fewest points round the circle. A track has up to three more. */
  corners: number
  /** No bend may have a smaller radius than this. */
  tightest: number
  /** No two stretches may come closer than this. */
  room: number
  shortest: number
  longest: number
}

/** Tuesday to Thursday, and what the prototype's seven tracks were made with. */
export const MIDWEEK: TrackKind = { field: 1500, corners: 12, tightest: 36, room: 74, shortest: 3900, longest: 5000 }

export interface MadeTrack extends Curve {
  seed: number
  /** How many it threw away first, and this one. */
  tries: number
}

const MOST_TRIES = 400
const EDGE = 60

/** No bend too tight to drive, and no two stretches so close that one looks like the other. */
export function isDrivable(points: readonly Point[], { tightest, room }: Pick<TrackKind, 'tightest' | 'room'>): boolean {
  const n = points.length
  for (let i = 0; i < n; i++) {
    if (Math.abs(bendAt(points, i)) > 1 / tightest)
      return false
    for (let j = i + 1; j < n; j += 2) {
      const apart = Math.min(j - i, n - j + i) * GAP
      if (apart < room * 1.9)
        continue
      const dx = points[i]![0] - points[j]![0]
      const dy = points[i]![1] - points[j]![1]
      if (dx * dx + dy * dy < room * room)
        return false
    }
  }
  return true
}

/** Puts the start on the straightest stretch. */
function fromStraightest(points: readonly Point[]): Point[] {
  const n = points.length
  let best = 0
  let low = 1e9
  for (let i = 0; i < n; i++) {
    let bend = 0
    for (let k = -14; k <= 8; k++)
      bend += Math.abs(bendAt(points, (i + k + n) % n))
    if (bend < low) {
      low = bend
      best = i
    }
  }
  return points.slice(best).concat(points.slice(0, best))
}

/**
 * A track from a number: points round a circle, pushed in and out, thrown away until one can be driven. Uses sine and
 * cosine, which phones do not agree on, so a season is made once, rounded and saved. Nothing is made on the day.
 */
export function makeTrack(seed: number, kind: TrackKind = MIDWEEK): MadeTrack | null {
  const middle = kind.field / 2
  for (let go = 0; go < MOST_TRIES; go++) {
    const random = createRng(seed * 1000 + go).next
    const n = kind.corners + Math.floor(random() * 4)
    const corners: Point[] = []
    const twist = random() * 6.283
    for (let i = 0; i < n; i++) {
      const angle = twist + (i + (random() - 0.5) * 0.55) / n * 6.283185
      const reach = 0.42 + random() * 0.58
      corners.push([middle + Math.cos(angle) * reach * (middle - EDGE), middle + Math.sin(angle) * reach * (middle - EDGE)])
    }
    const curve = smoothLoop(corners)
    if (curve.length > kind.shortest && curve.length < kind.longest && isDrivable(curve.points, kind))
      return { points: fromStraightest(curve.points), length: curve.length, seed, tries: go + 1 }
  }
  return null
}

/** As it is saved: whole numbers, which every phone reads the same. */
export const roundPoints = (points: readonly Point[]): Point[] => points.map(([x, y]) => [Math.round(x), Math.round(y)])
