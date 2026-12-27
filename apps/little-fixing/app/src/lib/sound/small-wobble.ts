import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush } from './draw'

/** The short sounds of Great Wobbling: the whole village going over, a cable car, and the post that comes by it. */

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

/** Two rings of a very small bell, and a creak of wicker: there is something of yours at the end of the cable. */
function drawBasket(samples: Float32Array) {
  for (const [at, frequency] of [[0, 1568], [0.24, 1976]] as const) {
    addTone(samples, { at, seconds: 0.7, frequency, gain: 0.12, decay: 7 })
    addTone(samples, { at, seconds: 0.3, frequency: frequency * 2.76, gain: 0.03, decay: 16 })
  }
  addHush(samples, { at: 0.5, seconds: 0.35, gain: 0.05, seed: 157, middle: through => 1300 - 500 * through, narrow: 0.6 })
}

export const WOBBLE_DRAWINGS = {
  'basket': { seconds: 1.1, draw: drawBasket },
  'leaning': { seconds: 1, draw: drawLean },
  'cable-car': { seconds: 3.3, draw: drawCableCar },
} satisfies Record<string, Drawing>

export type WobbleSound = keyof typeof WOBBLE_DRAWINGS
