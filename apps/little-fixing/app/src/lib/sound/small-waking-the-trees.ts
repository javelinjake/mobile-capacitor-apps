import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** Waking the Trees: a saucepan, a rattle, a drum, what a hundred-year-old tree sounds like getting up, and everybody at once. */

/** Fitz’s: a small pan, hit on the side with a wooden spoon. More of a “tok” than a bell, and over at once. */
function drawPan(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.02, gain: 0.2, seed: 301, middle: () => 1500, narrow: 1.4, level: away })
  addTone(samples, { at: 0, seconds: 0.2, frequency: 620, slideTo: 598, gain: 0.26, decay: 24 })
  addTone(samples, { at: 0, seconds: 0.16, frequency: 1475, gain: 0.08, decay: 34 })
}

/** Yours, if it is Bex’s: a bigger one, with a dent in it. */
function drawSaucepan(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.02, gain: 0.18, seed: 311, middle: () => 900, narrow: 1.2, level: away })
  addTone(samples, { at: 0, seconds: 0.22, frequency: 392, slideTo: 374, gain: 0.28, decay: 20 })
  addTone(samples, { at: 0, seconds: 0.16, frequency: 1010, gain: 0.08, decay: 30 })
}

/** Last year’s peas, all arriving at the same end. */
function drawRattle(samples: Float32Array) {
  for (let pea = 0; pea < 7; pea++)
    addHush(samples, { at: pea * 0.011, seconds: 0.03, gain: 0.26 - pea * 0.024, seed: 320 + pea, middle: () => 2300 + (pea % 3) * 420, narrow: 2.2, level: away })
  addTone(samples, { at: 0, seconds: 0.07, frequency: 300, slideTo: 230, gain: 0.14, decay: 40 })
}

/** Bea’s. It is bigger than she is, if she crouches. */
function drawDrum(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.45, frequency: 112, slideTo: 68, gain: 0.42, decay: 9 })
  addHush(samples, { at: 0, seconds: 0.05, gain: 0.12, seed: 331, middle: () => 420, narrow: 1, level: away })
}

/** A long creak all the way up, the snow coming off, and three small notes with the lantern. */
function drawAwake(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.5, gain: 0.1, hertz: through => 92 + 70 * through + 9 * Math.sin(through * 60), overtones: [1, 0.6, 0.45, 0.3, 0.2] })
  addHush(samples, { at: 0.34, seconds: 0.5, gain: 0.16, seed: 341, middle: through => 900 - 500 * through, narrow: 0.8, level: swell })
  for (const [at, hertz] of [[0.5, 523], [0.66, 659], [0.82, 784]] as const) {
    addTone(samples, { at, seconds: 0.9, frequency: hertz, gain: 0.13, decay: 5 })
    addTone(samples, { at, seconds: 0.5, frequency: hertz * 2, gain: 0.035, decay: 9 })
  }
}

/** Two breaths, in and out, and something wooden turning over. */
function drawLieIn(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.45, gain: 0.1, seed: 351, middle: through => 420 + 260 * through, narrow: 1.6, level: swell })
  addHush(samples, { at: 0.5, seconds: 0.6, gain: 0.09, seed: 352, middle: through => 640 - 330 * through, narrow: 1.6, level: swell })
  addCall(samples, { at: 0.35, seconds: 0.3, gain: 0.05, hertz: through => 130 - 40 * through, overtones: [1, 0.5, 0.35, 0.2] })
}

/** Pans, lids, a bell, a whistle and a drum, none of them quite together. */
function drawEverybody(samples: Float32Array) {
  for (const [at, hertz, gain] of [[0, 620, 0.1], [0.03, 392, 0.1], [0.07, 508, 0.08], [0.16, 620, 0.08], [0.19, 430, 0.08], [0.3, 392, 0.07], [0.33, 560, 0.06], [0.44, 620, 0.05]] as const)
    addTone(samples, { at, seconds: 0.24, frequency: hertz, gain, decay: 17 })
  addTone(samples, { at: 0.02, seconds: 0.5, frequency: 108, slideTo: 66, gain: 0.26, decay: 8 })
  addTone(samples, { at: 0.1, seconds: 0.8, frequency: 1318, gain: 0.04, decay: 5 })
  addCall(samples, { at: 0.12, seconds: 0.4, gain: 0.04, hertz: through => 1150 + 60 * Math.sin(through * 50), overtones: [1, 0.2] })
  addHush(samples, { at: 0, seconds: 0.55, gain: 0.09, seed: 361, middle: () => 1900, narrow: 0.7, level: away })
}

export type WakingSound = 'wake-pan' | 'wake-saucepan' | 'wake-rattle' | 'wake-drum' | 'wake-awake' | 'wake-lie-in' | 'wake-everybody'

export const WAKING_DRAWINGS: Readonly<Record<WakingSound, Drawing>> = {
  'wake-pan': { seconds: 0.22, draw: drawPan },
  'wake-saucepan': { seconds: 0.24, draw: drawSaucepan },
  'wake-rattle': { seconds: 0.14, draw: drawRattle },
  'wake-drum': { seconds: 0.48, draw: drawDrum },
  'wake-awake': { seconds: 1.75, draw: drawAwake },
  'wake-lie-in': { seconds: 1.15, draw: drawLieIn },
  'wake-everybody': { seconds: 0.95, draw: drawEverybody },
}
