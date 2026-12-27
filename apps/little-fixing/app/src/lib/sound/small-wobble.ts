import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush } from './draw'

/** The short sounds of Great Wobbling: the whole village going over, and a cable car. */

/** Three decks, one after another, and something in the café that rolls. */
function drawLean(samples: Float32Array) {
  for (const [deck, at] of [0, 0.17, 0.36].entries())
    addCall(samples, { at, seconds: 0.42, gain: 0.02, hertz: through => 150 + deck * 24 - 34 * through + 5 * Math.sin(through * 44), overtones: [1, 0.7, 0.5, 0.35, 0.2] })
  addHush(samples, { at: 0.3, seconds: 0.5, gain: 0.05, seed: 151, middle: through => 900 + 300 * through, narrow: 0.5 })
  addTone(samples, { at: 0.8, seconds: 0.12, frequency: 1180, slideTo: 1080, gain: 0.05, decay: 46 })
}

/** Off with a clunk, and then the rope running over the wheels, and a tick for every one of them. */
function drawCableCar(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.18, frequency: 210, slideTo: 130, gain: 0.22, decay: 30 })
  addHush(samples, { at: 0.1, seconds: 3.1, gain: 0.12, seed: 153, middle: () => 480, narrow: 0.7 })
  addCall(samples, { at: 0.15, seconds: 3, gain: 0.016, hertz: through => 176 + 44 * Math.sin(Math.min(1, through * 3) * Math.PI / 2), overtones: [1, 0.4, 0.3, 0.1] })
  for (let wheel = 0; wheel < 9; wheel++)
    addTone(samples, { at: 0.5 + wheel * 0.29, seconds: 0.06, frequency: wheel % 2 === 0 ? 640 : 560, slideTo: 430, gain: 0.06, decay: 70 })
}

export const WOBBLE_DRAWINGS = {
  'leaning': { seconds: 1, draw: drawLean },
  'cable-car': { seconds: 3.3, draw: drawCableCar },
} satisfies Record<string, Drawing>

export type WobbleSound = keyof typeof WOBBLE_DRAWINGS
