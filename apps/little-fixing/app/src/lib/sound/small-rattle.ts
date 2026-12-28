import type { Drawing } from './small'
import { addTone } from '@ld/game'

/** A rattle, heard with your ear to something else: a few slow taps from across the room, and a loud quick buzz from right beside it. */
function rattle(taps: number, every: number, gain: number): Drawing {
  return {
    seconds: taps * every + 0.08,
    draw(samples) {
      for (let tap = 0; tap < taps; tap++)
        addTone(samples, { at: tap * every, seconds: 0.05, frequency: tap % 2 ? 610 : 700, slideTo: 420, gain, decay: 75 })
    },
  }
}

export const RATTLE_DRAWINGS = {
  'rattle-far': rattle(2, 0.3, 0.05),
  'rattle-nearer': rattle(4, 0.16, 0.1),
  'rattle-close': rattle(9, 0.075, 0.18),
} satisfies Record<string, Drawing>

export type RattleSound = keyof typeof RATTLE_DRAWINGS
