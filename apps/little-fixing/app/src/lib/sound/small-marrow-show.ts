import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Marrow Show: callipers, a pencil, a pin, and three different ways for a piece of a marrow not to be on it any more. */

/** The jaw running in along the ruler. */
function drawSlide(samples: Float32Array) {
  for (let notch = 0; notch < 9; notch++)
    addTone(samples, { at: notch * 0.027, seconds: 0.016, frequency: 1450 + notch * 70, gain: 0.028 + notch * 0.003, decay: 190 })
  addHush(samples, { at: 0, seconds: 0.27, gain: 0.03, seed: 401, middle: through => 2200 + 900 * through, narrow: 1.3, level: swell })
}

/** Shut, on something that gives a little. */
function drawClick(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.05, frequency: 2100, gain: 0.07, decay: 95 })
  addTone(samples, { at: 0.004, seconds: 0.12, frequency: 210, slideTo: 165, gain: 0.2, decay: 32 })
  addHush(samples, { at: 0, seconds: 0.06, gain: 0.1, seed: 411, middle: () => 900, narrow: 1, level: away })
}

/** A step along some grass. */
function drawStep(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.12, gain: 0.11, seed: 421, middle: through => 1500 - 500 * through, narrow: 0.9, level: swell })
  addHush(samples, { at: 0.13, seconds: 0.11, gain: 0.08, seed: 422, middle: through => 1300 - 400 * through, narrow: 0.9, level: swell })
}

/** Round, down, and a dot. */
function drawPencil(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.17, gain: 0.09, seed: 431, middle: through => 2500 + 900 * Math.sin(through * 5), narrow: 1.4, level: swell })
  addHush(samples, { at: 0.17, seconds: 0.07, gain: 0.08, seed: 432, middle: () => 2100, narrow: 1.4, level: swell })
  addTone(samples, { at: 0.29, seconds: 0.03, frequency: 760, gain: 0.09, decay: 130 })
}

/** Ribbon, and then it is on. */
function drawRosette(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.14, gain: 0.08, seed: 441, middle: through => 3000 - 900 * through, narrow: 1.2, level: swell })
  addTone(samples, { at: 0.12, seconds: 0.2, frequency: 784, gain: 0.08, decay: 17 })
  addTone(samples, { at: 0.19, seconds: 0.24, frequency: 1175, gain: 0.07, decay: 15 })
}

/** Out it comes, over two sheds, and there is a pond. */
function drawBung(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.09, frequency: 210, slideTo: 760, gain: 0.3, decay: 30 })
  addHush(samples, { at: 0.01, seconds: 0.08, gain: 0.14, seed: 451, middle: () => 1200, narrow: 0.8, level: away })
  // A whistle, going up and coming down further off.
  addCall(samples, { at: 0.1, seconds: 0.62, gain: 0.05, hertz: through => 900 + 760 * Math.sin(Math.PI * (0.15 + through * 0.85)), overtones: [1, 0.08], level: through => Math.min(1, through * 14) * (1 - through * 0.75) })
  addTone(samples, { at: 0.76, seconds: 0.12, frequency: 240, slideTo: 620, gain: 0.12, decay: 24 })
  addHush(samples, { at: 0.77, seconds: 0.3, gain: 0.07, seed: 452, middle: through => 1400 - 600 * through, narrow: 1.1, level: away })
}

/** It goes slowly, and then it lands all at once. */
function drawFiller(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.34, gain: 0.05, hertz: through => 330 - 150 * through + 12 * Math.sin(through * 60), overtones: [1, 0.5, 0.25], level: swell })
  addTone(samples, { at: 0.36, seconds: 0.18, frequency: 150, slideTo: 88, gain: 0.32, decay: 17 })
  addHush(samples, { at: 0.36, seconds: 0.2, gain: 0.16, seed: 461, middle: through => 640 - 330 * through, narrow: 0.9, level: away })
}

/** Off, like a sock. */
function drawSleeve(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.36, gain: 0.12, seed: 471, middle: through => 700 + 1900 * through * through, narrow: 1.1, level: swell })
  addTone(samples, { at: 0.35, seconds: 0.09, frequency: 420, slideTo: 880, gain: 0.16, decay: 30 })
  addTone(samples, { at: 0.5, seconds: 0.08, frequency: 520, gain: 0.07, decay: 46 })
  addTone(samples, { at: 0.6, seconds: 0.07, frequency: 560, gain: 0.05, decay: 50 })
}

/** Everybody, in gardening gloves. */
function drawClap(samples: Float32Array) {
  for (let hands = 0; hands < 26; hands++) {
    const at = hands * 0.034 + 0.02 * Math.sin(hands * 7.3) + 0.02
    addHush(samples, { at, seconds: 0.05, gain: 0.085 * (1 - hands / 34), seed: 481 + hands, middle: () => 820 + 260 * Math.sin(hands * 3.1), narrow: 0.9, level: away })
  }
}

/** Straight through, and a board under it. */
function drawCut(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.22, gain: 0.13, seed: 521, middle: through => 2600 - 1700 * through, narrow: 1, level: swell })
  addTone(samples, { at: 0.21, seconds: 0.12, frequency: 330, slideTo: 250, gain: 0.24, decay: 36 })
  addTone(samples, { at: 0.42, seconds: 0.1, frequency: 180, gain: 0.12, decay: 34 })
}

export type MarrowSound = 'marrow-slide' | 'marrow-click' | 'marrow-step' | 'marrow-pencil' | 'marrow-rosette' | 'marrow-bung' | 'marrow-filler' | 'marrow-sleeve' | 'marrow-clap' | 'marrow-cut'

export const MARROW_DRAWINGS: Readonly<Record<MarrowSound, Drawing>> = {
  'marrow-slide': { seconds: 0.3, draw: drawSlide },
  'marrow-click': { seconds: 0.14, draw: drawClick },
  'marrow-step': { seconds: 0.26, draw: drawStep },
  'marrow-pencil': { seconds: 0.33, draw: drawPencil },
  'marrow-rosette': { seconds: 0.45, draw: drawRosette },
  'marrow-bung': { seconds: 1.1, draw: drawBung },
  'marrow-filler': { seconds: 0.58, draw: drawFiller },
  'marrow-sleeve': { seconds: 0.7, draw: drawSleeve },
  'marrow-clap': { seconds: 1.02, draw: drawClap },
  'marrow-cut': { seconds: 0.54, draw: drawCut },
}
