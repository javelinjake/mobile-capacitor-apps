import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush } from './draw'

/** The short sounds of Nether Creak: an oar, and a wheel that has been still for a very long time. */

/** Three strokes: in with a plop, and then the pull. */
function drawOar(samples: Float32Array) {
  for (const [stroke, at] of [0, 1.15, 2.3].entries()) {
    addTone(samples, { at, seconds: 0.16, frequency: 300 + stroke * 20, slideTo: 520, gain: 0.12, decay: 26 })
    addHush(samples, { at: at + 0.06, seconds: 0.75, gain: 0.16, seed: 121 + stroke, middle: through => 520 + 500 * through, narrow: 0.8 })
    addCall(samples, { at: at + 0.62, seconds: 0.18, gain: 0.012, hertz: through => 240 + 40 * through, overtones: [1, 0.6, 0.4] })
  }
}

/** The rope going round the drum: a small click for every tooth, and the water along the side. */
function drawWinding(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 3.2, gain: 0.14, seed: 131, middle: () => 620, narrow: 0.9 })
  for (let tooth = 0; tooth < 26; tooth++)
    addTone(samples, { at: 0.06 + tooth * 0.118, seconds: 0.05, frequency: tooth % 2 === 0 ? 900 : 760, slideTo: 560, gain: 0.06, decay: 80 })
}

/** One long creak, going down, and then the water finding out that there is somewhere to go. */
function drawWheel(samples: Float32Array) {
  addCall(samples, { at: 0.1, seconds: 1.1, gain: 0.05, hertz: through => 210 - 70 * through + 9 * Math.sin(through * 60), overtones: [1, 0.8, 0.6, 0.5, 0.3] })
  addCall(samples, { at: 1.35, seconds: 0.6, gain: 0.035, hertz: through => 170 + 40 * through, overtones: [1, 0.8, 0.5, 0.3] })
  addHush(samples, { at: 0.5, seconds: 3, gain: 0.34, seed: 141, middle: through => 420 + 700 * through, narrow: 1.1 })
  for (let paddle = 0; paddle < 6; paddle++)
    addTone(samples, { at: 1 + paddle * 0.42, seconds: 0.2, frequency: 150, slideTo: 96, gain: 0.14, decay: 26 })
}

export const CREAK_DRAWINGS = {
  'oar': { seconds: 3.3, draw: drawOar },
  'winding': { seconds: 3.3, draw: drawWinding },
  'mill-wheel': { seconds: 3.6, draw: drawWheel },
} satisfies Record<string, Drawing>

export type CreakSound = keyof typeof CREAK_DRAWINGS
