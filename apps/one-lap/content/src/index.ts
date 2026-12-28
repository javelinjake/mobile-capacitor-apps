import type { Point, Track } from '@ld/one-lap-core'
import levels from '../data/levels.json' with { type: 'json' }
import winter2026 from '../data/winter-2026.json' with { type: 'json' }

// Every track of every season, and every level, made and named ahead of time. Only the server's import script, the mock
// and tests may read this. The live app must never carry it: tomorrow's track is in here, and somebody would look. A
// test on the live bundle checks.

/** A track as `make-season` and `make-levels` save it. */
export interface MadeTrack extends Track {
  /** The number it was made from. */
  seed: number
  points: Point[]
}

/** The seasons there are tracks for, each in order of day. */
export const SEASONS_MADE: Readonly<Record<string, readonly MadeTrack[]>> = {
  'winter-2026': winter2026 as unknown as MadeTrack[],
}

/** The levels, cup by cup, in the order they are worked through. */
export const LEVELS_MADE = levels as unknown as readonly MadeTrack[]

export const allTracks = (): MadeTrack[] => [...Object.values(SEASONS_MADE).flat(), ...LEVELS_MADE]
