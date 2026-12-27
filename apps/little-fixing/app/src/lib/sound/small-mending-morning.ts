import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away, swell } from './draw'

/** Mending Morning: a paper bag, something turned over on a tablecloth, a good look, and either the part or the tape. */

/** Paper, and then something put down on cloth. */
function drawBag(samples: Float32Array) {
  for (const [at, gain, seed] of [[0, 0.1, 211], [0.09, 0.14, 212], [0.2, 0.11, 213]] as const)
    addHush(samples, { at, seconds: 0.13, gain, seed, middle: through => 3200 - 900 * through, narrow: 1.4, level: swell })
  addTone(samples, { at: 0.36, seconds: 0.12, frequency: 165, slideTo: 98, gain: 0.26, decay: 30 })
  addHush(samples, { at: 0.36, seconds: 0.08, gain: 0.12, seed: 214, middle: () => 520, narrow: 1.2, level: away })
}

/** Up, over, and down on its other side. */
function drawTurn(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.16, gain: 0.08, seed: 221, middle: through => 900 + 900 * through, narrow: 2, level: swell })
  addTone(samples, { at: 0.17, seconds: 0.1, frequency: 210, slideTo: 130, gain: 0.22, decay: 34 })
  addHush(samples, { at: 0.17, seconds: 0.06, gain: 0.1, seed: 222, middle: () => 700, narrow: 1.2, level: away })
}

/** The rim of the glass on the edge of the thing. */
function drawGlass(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.5, frequency: 1318, gain: 0.09, decay: 9 })
  addTone(samples, { at: 0.004, seconds: 0.4, frequency: 3490, gain: 0.03, decay: 14 })
}

/** Snips in, and two notes going up. */
function drawRight(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.04, gain: 0.16, seed: 231, middle: () => 2400, narrow: 1.6, level: away })
  for (const [at, hertz] of [[0.05, 523], [0.17, 784]] as const) {
    addTone(samples, { at, seconds: 0.55, frequency: hertz, gain: 0.14, decay: 7 })
    addTone(samples, { at, seconds: 0.3, frequency: hertz * 2, gain: 0.04, decay: 13 })
  }
}

/** Off the roll, bitten through, and smoothed down with a thumb. */
function drawTape(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.42, gain: 0.13, seed: 241, middle: through => 1500 + 1500 * through + (Math.floor(through * 26) % 2) * 700, narrow: 1.5, level: through => Math.min(1, through * 12) * (1 - through * 0.35) })
  addHush(samples, { at: 0.44, seconds: 0.03, gain: 0.18, seed: 242, middle: () => 2600, narrow: 1.4, level: away })
  addTone(samples, { at: 0.56, seconds: 0.09, frequency: 180, slideTo: 130, gain: 0.2, decay: 36 })
}

export type MendingSound = 'mend-bag' | 'mend-turn' | 'mend-glass' | 'mend-right' | 'mend-tape'

export const MENDING_DRAWINGS: Readonly<Record<MendingSound, Drawing>> = {
  'mend-bag': { seconds: 0.5, draw: drawBag },
  'mend-turn': { seconds: 0.3, draw: drawTurn },
  'mend-glass': { seconds: 0.52, draw: drawGlass },
  'mend-right': { seconds: 0.75, draw: drawRight },
  'mend-tape': { seconds: 0.68, draw: drawTape },
}
