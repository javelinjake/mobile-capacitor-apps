import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away, swell } from './draw'

/** The Pancake Race: up, over, and down, in a pan or on something else, and six people being pleased about it. */

/** The pan going up from underneath it, and a soft whirr as it turns. */
function drawFlip(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.12, frequency: 520, gain: 0.08, decay: 30 })
  addHush(samples, { at: 0, seconds: 0.28, gain: 0.16, seed: 401, middle: through => 500 + 900 * through, narrow: 1.1, level: swell })
}

/** Home: flat, warm, and with a bit of a ring to it from the pan. */
function drawLand(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.06, gain: 0.26, seed: 411, middle: () => 620, narrow: 0.9, level: away })
  addTone(samples, { at: 0, seconds: 0.1, frequency: 170, slideTo: 120, gain: 0.26, decay: 26 })
  addTone(samples, { at: 0.01, seconds: 0.4, frequency: 740, gain: 0.06, decay: 12 })
}

/** Not home. Something soft, on something it was not meant for, and then a small “oh”. */
function drawSplat(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.11, gain: 0.3, seed: 421, middle: through => 480 - 220 * through, narrow: 0.8, level: away })
  addTone(samples, { at: 0.16, seconds: 0.16, frequency: 392, slideTo: 370, gain: 0.12, decay: 12 })
  addTone(samples, { at: 0.32, seconds: 0.26, frequency: 311, slideTo: 290, gain: 0.12, decay: 10 })
}

/** Over the line, and a street’s worth of people, some way off. */
function drawHome(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 1.3, gain: 0.13, seed: 431, middle: through => 1100 + 260 * Math.sin(through * 26), narrow: 0.8, level: swell })
  for (const [at, hertz] of [[0, 523], [0.12, 659], [0.24, 784], [0.42, 1047]] as const)
    addTone(samples, { at, seconds: 0.5, frequency: hertz, gain: 0.11, decay: 7 })
}

/** Six of them, one after another, on six people. */
function drawAllDown(samples: Float32Array) {
  for (let one = 0; one < 6; one++) {
    const at = [0, 0.09, 0.15, 0.27, 0.33, 0.52][one]!
    addHush(samples, { at, seconds: 0.09, gain: 0.22, seed: 440 + one, middle: through => 560 - 30 * one - 200 * through, narrow: 0.8, level: away })
    addTone(samples, { at, seconds: 0.09, frequency: 190 - one * 9, slideTo: 130, gain: 0.14, decay: 26 })
  }
}

export type PancakeSound = 'pancake-flip' | 'pancake-land' | 'pancake-splat' | 'pancake-home' | 'pancake-all-down'

export const PANCAKE_DRAWINGS: Readonly<Record<PancakeSound, Drawing>> = {
  'pancake-flip': { seconds: 0.3, draw: drawFlip },
  'pancake-land': { seconds: 0.42, draw: drawLand },
  'pancake-splat': { seconds: 0.6, draw: drawSplat },
  'pancake-home': { seconds: 1.35, draw: drawHome },
  'pancake-all-down': { seconds: 0.64, draw: drawAllDown },
}
