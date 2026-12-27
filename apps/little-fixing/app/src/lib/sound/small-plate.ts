import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away } from './draw'

/** The sounds of filling a plate: light plastic on a metal bed. */

/** One block coming down flat: a knock, and the bed ringing very quietly under it. */
function addKnock(samples: Float32Array, at: number, hertz: number, gain: number) {
  addTone(samples, { at, seconds: 0.08, frequency: hertz, slideTo: hertz * 0.72, gain, decay: 62 })
  addTone(samples, { at, seconds: 0.18, frequency: hertz * 3.02, gain: gain * 0.16, decay: 26 })
  addHush(samples, { at, seconds: 0.025, gain: gain * 0.7, seed: 151, middle: () => 1900, narrow: 0.9, level: away })
}

const drawBlockDown = (samples: Float32Array) => addKnock(samples, 0, 560, 0.18)

/** Picked up by one edge and put down on another. */
function drawBlockTurn(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.05, frequency: 760, slideTo: 980, gain: 0.08, decay: 60 })
  addKnock(samples, 0.07, 640, 0.11)
}

/** Back beside the plate, on the mat, which is softer. */
function drawBlockOff(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.1, frequency: 300, slideTo: 210, gain: 0.15, decay: 44 })
  addHush(samples, { at: 0, seconds: 0.05, gain: 0.1, seed: 152, middle: () => 800, narrow: 0.8, level: away })
}

/** A handful of them, one after another. */
function drawBlocksDown(samples: Float32Array) {
  for (const [index, hertz] of [520, 590, 545, 640, 700].entries())
    addKnock(samples, index * 0.055 + (index % 2) * 0.008, hertz, 0.14)
}

export type PlateSound = 'block-down' | 'block-turn' | 'block-off' | 'blocks-down'

export const PLATE_DRAWINGS: Readonly<Record<PlateSound, Drawing>> = {
  'block-down': { seconds: 0.2, draw: drawBlockDown },
  'block-turn': { seconds: 0.27, draw: drawBlockTurn },
  'block-off': { seconds: 0.12, draw: drawBlockOff },
  'blocks-down': { seconds: 0.45, draw: drawBlocksDown },
}
