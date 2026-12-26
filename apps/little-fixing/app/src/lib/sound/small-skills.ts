import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The short sounds of the three skills past the harbour: laying a part down and bending it, drawing one, and gears. */

/** Something light, put down on a metal bed. */
function drawLayDown(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.07, frequency: 620, slideTo: 410, gain: 0.16, decay: 70 })
  addHush(samples, { at: 0, seconds: 0.03, gain: 0.12, seed: 121, middle: () => 1700, narrow: 0.9, level: away })
}

/** Plastic creaking as it goes over. */
function addCreak(samples: Float32Array, upTo: number) {
  addCall(samples, { at: 0, seconds: upTo, gain: 0.06, hertz: through => 210 + 190 * through, overtones: [1, 0.6, 0.45, 0.3], level: swell })
}

/** It goes over, and comes back with a wobble. */
function drawSpringsBack(samples: Float32Array) {
  addCreak(samples, 0.3)
  addCall(samples, { at: 0.4, seconds: 0.5, gain: 0.12, hertz: through => 250 + 60 * Math.sin(through * Math.PI * 9) * (1 - through), overtones: [1, 0.3, 0.12], level: away })
}

/** It goes over, and does not. */
function drawPing(samples: Float32Array) {
  addCreak(samples, 0.26)
  addHush(samples, { at: 0.26, seconds: 0.03, gain: 0.3, seed: 131, middle: () => 3200, narrow: 1.2, level: away })
  addTone(samples, { at: 0.26, seconds: 0.55, frequency: 1760, slideTo: 1840, gain: 0.15, decay: 9 })
  addTone(samples, { at: 0.26, seconds: 0.3, frequency: 4650, gain: 0.05, decay: 18 })
}

export type SkillSound = 'lay-down' | 'springs-back' | 'ping'

export const SKILL_DRAWINGS: Readonly<Record<SkillSound, Drawing>> = {
  'lay-down': { seconds: 0.08, draw: drawLayDown },
  'springs-back': { seconds: 0.92, draw: drawSpringsBack },
  'ping': { seconds: 0.84, draw: drawPing },
}
