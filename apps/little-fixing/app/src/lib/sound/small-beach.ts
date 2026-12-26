import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away } from './draw'

/** The short sounds of the beach: something coming up out of the sand, and something going into a tub. */

/** Sand running off it. */
function drawPickUp(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.13, gain: 0.11, seed: 91, middle: through => 1500 + 1500 * through, narrow: 1, level: away })
  addTone(samples, { at: 0.05, seconds: 0.09, frequency: 620, slideTo: 930, gain: 0.1, decay: 34 })
}

/** Something you will be keeping. */
function drawFind(samples: Float32Array) {
  drawPickUp(samples)
  for (const [index, frequency] of [784, 1046.5, 1318.5].entries())
    addTone(samples, { at: 0.12 + index * 0.09, seconds: index === 2 ? 0.6 : 0.25, frequency, gain: 0.075, decay: index === 2 ? 7 : 15 })
}

/** The bottom of a plastic tub, hit by a bottle top. It rings a note as well if that was the right one. */
function tub(hertz: number, note?: number): Drawing {
  return {
    seconds: 0.4,
    draw(samples) {
      // It has to get there first.
      const at = 0.17
      addTone(samples, { at, seconds: 0.14, frequency: hertz, slideTo: hertz * 0.72, gain: 0.2, decay: 30 })
      addHush(samples, { at, seconds: 0.04, gain: 0.08, seed: 93, middle: () => 1700, narrow: 0.8, level: away })
      addTone(samples, { at: at + 0.09, seconds: 0.08, frequency: hertz * 1.25, slideTo: hertz, gain: 0.07, decay: 40 })
      if (note)
        addTone(samples, { at: at + 0.02, seconds: 0.21, frequency: note, gain: 0.06, decay: 17 })
    },
  }
}

/** Ten notes on the way up, so ten bits in the right tubs are a small tune. One in the wrong tub only thuds, and the tune waits. */
const TUNE = {
  'in-the-tub-1': 392,
  'in-the-tub-2': 440,
  'in-the-tub-3': 523.3,
  'in-the-tub-4': 587.3,
  'in-the-tub-5': 659.3,
  'in-the-tub-6': 784,
  'in-the-tub-7': 880,
  'in-the-tub-8': 1046.5,
  'in-the-tub-9': 1174.7,
  'in-the-tub-10': 1318.5,
} as const
type Note = keyof typeof TUNE
const NOTES = Object.keys(TUNE) as Note[]

/** What the bit you have just put in the right tub sounds like, when that makes so many right. */
export const rightSound = (right: number): Note => NOTES[Math.min(right, NOTES.length) - 1]!

export const BEACH_DRAWINGS = {
  'pick-up': { seconds: 0.18, draw: drawPickUp },
  'find': { seconds: 0.95, draw: drawFind },
  ...Object.fromEntries(NOTES.map(name => [name, tub(330, TUNE[name])])) as Record<Note, Drawing>,
  'in-the-tub-wrong': tub(196),
} satisfies Record<string, Drawing>

export type BeachSound = keyof typeof BEACH_DRAWINGS
