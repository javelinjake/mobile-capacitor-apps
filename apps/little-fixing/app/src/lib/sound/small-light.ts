import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Other Light, by ear: post on the mat, a shutter, a wheel going round to a letter, and a boat tying up. */

/** Through the door, and flat on the mat. */
function drawLetter(samples: Float32Array) {
  for (const [at, gain] of [[0, 0.14], [0.13, 0.09]] as const)
    addTone(samples, { at, seconds: 0.09, frequency: 520, slideTo: 330, gain, decay: 50 })
  addHush(samples, { at: 0.24, seconds: 0.2, gain: 0.2, seed: 141, middle: through => 2400 - 1300 * through, narrow: 0.8, level: away })
}

/** Six slats at once, which is how you know they are all the same. */
function drawShutter(samples: Float32Array) {
  for (let slat = 0; slat < 6; slat++)
    addTone(samples, { at: slat * 0.011, seconds: 0.06, frequency: 900 + slat * 70, slideTo: 520, gain: 0.06, decay: 70 })
  addTone(samples, { at: 0.09, seconds: 0.1, frequency: 240, slideTo: 170, gain: 0.16, decay: 40 })
}

/** The wheel stops on one. */
function drawWheel(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.05, frequency: 1250, slideTo: 900, gain: 0.12, decay: 90 })
}

/** And that is a letter. */
function drawFound(samples: Float32Array) {
  for (const [index, frequency] of [659.3, 987.8].entries())
    addTone(samples, { at: index * 0.08, seconds: 0.4, frequency, gain: 0.08, decay: 9 })
}

/** A rope taking the weight of a boat. */
function drawRope(samples: Float32Array) {
  for (const at of [0.7, 1.9])
    addCall(samples, { at, seconds: 0.55, gain: 0.05, hertz: through => 210 + 90 * swell(through) + 16 * Math.sin(through * 50), overtones: [1, 0.7, 0.5, 0.4, 0.2] })
  addHush(samples, { at: 0, seconds: 2.5, gain: 0.06, seed: 142, middle: through => 500 + 300 * swell(through), narrow: 0.8 })
}

/** One of them, a long way up. */
function drawGull(samples: Float32Array) {
  for (const [at, gain] of [[0.1, 0.05], [0.55, 0.04], [0.92, 0.03]] as const)
    addCall(samples, { at, seconds: 0.34, gain, hertz: through => 1050 + 420 * swell(through) - 200 * through, overtones: [1, 0.6, 0.35, 0.15] })
}

/** One low note, out to sea. */
function drawFogHorn(samples: Float32Array) {
  addCall(samples, { at: 0.25, seconds: 2.1, gain: 0.13, hertz: through => 98 - 6 * through, overtones: [1, 0.8, 0.6, 0.4, 0.25, 0.15], level: through => Math.min(1, through * 8) * Math.min(1, (1 - through) * 4) })
}

export type LightSound = 'letter' | 'shutter' | 'wheel' | 'wheel-stops' | 'rope' | 'gull' | 'fog-horn'

export const LIGHT_DRAWINGS: Readonly<Record<LightSound, Drawing>> = {
  'letter': { seconds: 0.5, draw: drawLetter },
  'shutter': { seconds: 0.25, draw: drawShutter },
  'wheel': { seconds: 0.08, draw: drawWheel },
  'wheel-stops': { seconds: 0.55, draw: drawFound },
  'rope': { seconds: 2.6, draw: drawRope },
  'gull': { seconds: 1.35, draw: drawGull },
  'fog-horn': { seconds: 2.45, draw: drawFogHorn },
}
