import type { Point, Track } from '@ld/one-lap-core'
import winter2026 from '../data/winter-2026.json' with { type: 'json' }

// Every track of every season, made and named ahead of time. Only the server's import script, the mock and tests may
// read this. The live app must never carry it: tomorrow's track is in here, and somebody would look. A test on the live
// bundle checks.

/** A track as `make-season` saves it. */
export interface MadeDay extends Track {
  /** The number it was made from. */
  seed: number
  points: Point[]
}

/** The seasons there are tracks for, each in order of day. */
export const SEASONS_MADE: Readonly<Record<string, readonly MadeDay[]>> = {
  'winter-2026': winter2026 as unknown as MadeDay[],
}

export const allTracks = (): MadeDay[] => Object.values(SEASONS_MADE).flat()
