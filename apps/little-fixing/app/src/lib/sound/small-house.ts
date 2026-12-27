import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/**
 * What goes wrong in your own house, by ear, and what each of them does instead once it is mended. A mended one waits until
 * the click has been heard, because nothing is as good as the click.
 */

const AFTER_THE_CLICK = 0.25

/** A lid with a cork in it, and steam that would like to be out. */
function drawKettleRattle(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 1.1, gain: 0.07, seed: 91, middle: through => 3000 + 900 * through, narrow: 0.9 })
  for (let knock = 0; knock < 12; knock++)
    addTone(samples, { at: 0.08 + knock * 0.075, seconds: 0.07, frequency: knock % 2 ? 2480 : 2110, gain: 0.05 + 0.02 * (knock % 3), decay: 62 })
}

/** It only knows the one song: up, and up again, and very pleased. */
function drawKettleSings(samples: Float32Array) {
  addHush(samples, { at: AFTER_THE_CLICK, seconds: 1.5, gain: 0.04, seed: 92, middle: () => 2600, narrow: 1.4 })
  addCall(samples, { at: AFTER_THE_CLICK + 0.15, seconds: 1.3, gain: 0.05, hertz: through => 1040 + 380 * Math.min(1, through * 1.9) + 14 * Math.sin(through * 60), overtones: [1, 0.22, 0.06], level: through => Math.min(1, through * 5) * Math.min(1, (1 - through) * 5) })
}

/** Wooden rings going one after the other, and then the curtain. */
function drawCurtainFalls(samples: Float32Array) {
  for (let ring = 0; ring < 6; ring++)
    addTone(samples, { at: ring * (0.09 - ring * 0.007), seconds: 0.07, frequency: 820 + ring * 60, slideTo: 540, gain: 0.12, decay: 66 })
  addHush(samples, { at: 0.42, seconds: 0.4, gain: 0.34, seed: 93, middle: through => 620 - 260 * through, narrow: 0.9, level: away })
}

/** All the way along the rail, and a stop at the end of it. */
function drawCurtainRuns(samples: Float32Array) {
  addHush(samples, { at: AFTER_THE_CLICK, seconds: 0.4, gain: 0.1, seed: 94, middle: through => 900 + 700 * through, narrow: 1.2 })
  for (let ring = 0; ring < 7; ring++)
    addTone(samples, { at: AFTER_THE_CLICK + 0.03 + ring * 0.055, seconds: 0.05, frequency: 760 + ring * 45, gain: 0.06, decay: 80 })
  addTone(samples, { at: AFTER_THE_CLICK + 0.45, seconds: 0.12, frequency: 430, slideTo: 300, gain: 0.14, decay: 44 })
}

/** A door, a wall, and everything on the shelf by it. */
function drawDoorBangs(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.2, frequency: 168, slideTo: 92, gain: 0.34, decay: 24 })
  addHush(samples, { at: 0, seconds: 0.09, gain: 0.26, seed: 95, middle: () => 900, narrow: 0.7, level: away })
  for (const [at, gain] of [[0.17, 0.08], [0.25, 0.05], [0.32, 0.03]] as const)
    addTone(samples, { at, seconds: 0.08, frequency: 1500, gain, decay: 60 })
}

/** Like shutting a cake. */
function drawDoorHushed(samples: Float32Array) {
  addHush(samples, { at: AFTER_THE_CLICK, seconds: 0.32, gain: 0.2, seed: 96, middle: through => 520 - 240 * through, narrow: 1 })
  addTone(samples, { at: AFTER_THE_CLICK + 0.22, seconds: 0.2, frequency: 150, slideTo: 104, gain: 0.2, decay: 22 })
}

/** One bracket giving way, slowly, and a bit of earth. */
function drawBoxSags(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.62, gain: 0.05, hertz: through => 430 - 190 * through + 26 * Math.sin(through * 44), overtones: [1, 0.7, 0.5, 0.35] })
  addTone(samples, { at: 0.6, seconds: 0.14, frequency: 250, slideTo: 150, gain: 0.24, decay: 38 })
  addHush(samples, { at: 0.62, seconds: 0.3, gain: 0.1, seed: 97, middle: () => 1900, narrow: 0.8, level: away })
}

/** Bex’s marble, put down on it to see. It rolls a very little way. */
function drawMarble(samples: Float32Array) {
  addTone(samples, { at: AFTER_THE_CLICK, seconds: 0.07, frequency: 2380, gain: 0.1, decay: 70 })
  addHush(samples, { at: AFTER_THE_CLICK + 0.06, seconds: 0.5, gain: 0.05, seed: 98, middle: through => 1500 - 700 * through, narrow: 2.4 })
}

/** One, and then just when you had stopped listening for it, another. */
function drawDrip(samples: Float32Array) {
  for (const [at, gain] of [[0, 1], [0.62, 0.8]] as const) {
    addTone(samples, { at, seconds: 0.09, frequency: 880, slideTo: 1720, gain: 0.13 * gain, decay: 34 })
    addTone(samples, { at: at + 0.05, seconds: 0.12, frequency: 1240, slideTo: 1540, gain: 0.05 * gain, decay: 30 })
  }
}

/** Both taps, with something floating about in it that has an opinion. */
function drawBathFills(samples: Float32Array) {
  addHush(samples, { at: AFTER_THE_CLICK, seconds: 1.5, gain: 0.2, seed: 99, middle: through => 700 + 900 * through, narrow: 0.9 })
  for (const at of [1.25, 1.47])
    addCall(samples, { at: AFTER_THE_CLICK + at, seconds: 0.15, gain: 0.05, hertz: through => 420 - 110 * through, overtones: [0.5, 1, 0.9, 0.7, 0.5, 0.3] })
}

/** Hanging on by one corner, in a draught. */
function drawFlapFlaps(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.26, gain: 0.04, hertz: through => 760 + 240 * swell(through), overtones: [1, 0.6, 0.4] })
  for (const [at, gain] of [[0.24, 0.2], [0.39, 0.12], [0.5, 0.07]] as const)
    addTone(samples, { at, seconds: 0.09, frequency: 380, slideTo: 260, gain, decay: 52 })
}

/** In, and then a word about how long it took. */
function drawCat(samples: Float32Array) {
  for (const [at, gain] of [[0, 0.12], [0.1, 0.07]] as const)
    addTone(samples, { at: AFTER_THE_CLICK + at, seconds: 0.08, frequency: 420, slideTo: 330, gain, decay: 56 })
  addCall(samples, { at: AFTER_THE_CLICK + 0.42, seconds: 0.46, gain: 0.06, hertz: through => 520 + 300 * Math.sin(Math.PI * Math.min(1, through * 1.25)), overtones: [0.7, 1, 0.55, 0.35, 0.16] })
}

/** A rope going through a wheel with nothing to hold it, and a week of washing. */
function drawAirerDrops(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.36, gain: 0.12, seed: 101, middle: through => 1200 + 1800 * through, narrow: 1.8, level: through => through })
  addHush(samples, { at: 0.35, seconds: 0.4, gain: 0.4, seed: 102, middle: () => 420, narrow: 0.9, level: away })
  addTone(samples, { at: 0.35, seconds: 0.16, frequency: 170, slideTo: 110, gain: 0.24, decay: 30 })
}

/** Up, a tooth at a time, each a little higher than the last. */
function drawAirerRises(samples: Float32Array) {
  for (let tooth = 0; tooth < 14; tooth++)
    addTone(samples, { at: AFTER_THE_CLICK + tooth * 0.085, seconds: 0.05, frequency: 900 + tooth * 55, slideTo: 700 + tooth * 55, gain: 0.09, decay: 88 })
}

/** Half a shade, coming down the stairs without you. */
function drawShadeFalls(samples: Float32Array) {
  for (const [at, gain] of [[0, 1], [0.17, 0.8], [0.33, 0.6], [0.48, 0.45]] as const) {
    addTone(samples, { at, seconds: 0.09, frequency: 640, slideTo: 470, gain: 0.15 * gain, decay: 54 })
    addHush(samples, { at, seconds: 0.05, gain: 0.12 * gain, seed: 103, middle: () => 1700, narrow: 0.9, level: away })
  }
}

/** The switch, and a warm sort of hum that is mostly in your head. */
function drawLampOn(samples: Float32Array) {
  addTone(samples, { at: AFTER_THE_CLICK, seconds: 0.03, frequency: 1800, slideTo: 1300, gain: 0.13, decay: 130 })
  for (const [index, frequency] of [392, 493.9, 587.3].entries())
    addTone(samples, { at: AFTER_THE_CLICK + 0.06 + index * 0.05, seconds: 0.8, frequency, gain: 0.05, decay: 5 })
}

export type HouseSound = 'kettle-rattle' | 'kettle-sings' | 'curtain-falls' | 'curtain-runs' | 'door-bangs' | 'door-hushed' | 'box-sags' | 'marble' | 'drip' | 'bath-fills' | 'flap-flaps' | 'cat' | 'airer-drops' | 'airer-rises' | 'shade-falls' | 'lamp-on'

export const HOUSE_DRAWINGS: Readonly<Record<HouseSound, Drawing>> = {
  'kettle-rattle': { seconds: 1.15, draw: drawKettleRattle },
  'kettle-sings': { seconds: 1.8, draw: drawKettleSings },
  'curtain-falls': { seconds: 0.86, draw: drawCurtainFalls },
  'curtain-runs': { seconds: 0.86, draw: drawCurtainRuns },
  'door-bangs': { seconds: 0.44, draw: drawDoorBangs },
  'door-hushed': { seconds: 0.72, draw: drawDoorHushed },
  'box-sags': { seconds: 0.96, draw: drawBoxSags },
  'marble': { seconds: 0.86, draw: drawMarble },
  'drip': { seconds: 0.84, draw: drawDrip },
  'bath-fills': { seconds: 1.95, draw: drawBathFills },
  'flap-flaps': { seconds: 0.64, draw: drawFlapFlaps },
  'cat': { seconds: 1.18, draw: drawCat },
  'airer-drops': { seconds: 0.8, draw: drawAirerDrops },
  'airer-rises': { seconds: 1.5, draw: drawAirerRises },
  'shade-falls': { seconds: 0.62, draw: drawShadeFalls },
  'lamp-on': { seconds: 1.15, draw: drawLampOn },
}
