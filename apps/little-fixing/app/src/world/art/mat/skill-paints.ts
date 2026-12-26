import type { Stuff } from './carve'

/** The colours of the paper and the gears on the mat, for the three skills past the harbour. The rest of the bench is in `paints.ts`. */

/** Squared paper: every line, and every fifth. */
export const SQUARED = { line: '#D5DFE0', fifth: '#9FBFC4' } as const

/** An old photograph has gone brown. */
export const PHOTO = { paper: '#E9D3A2', line: '#D9BE88', thing: '#8A5A3C', shade: '#6E4530' } as const

/** A sketch, on squared paper of its own. `here` is the row you are drawing in, so that you can count from here to there. */
export const SKETCH = { pencil: '#6B5F86', line: '#E6DCC4', here: 'rgba(242, 181, 58, 0.55)' } as const

/** A gear that nothing turns yet is a shade darker all over: yours, and the ones that were there already. */
export const IDLE = {
  red: ['#C9705F', '#A4483F', '#7E3337', '#5A2730'],
  steel: ['#A4AAB8', '#7F8597', '#625F7C', '#4A4568'],
} as const satisfies Record<string, Stuff>
export const GEAR_SHADOW = '#20123A'

/** The tray: a place, the edge of it, and the round where a gear lives when it is somewhere else. */
export const TRAY = { place: '#E4D6B8', edge: '#CDBB96', round: '#D5C5A2' } as const
export const WHITE = '#FFFFFF'
