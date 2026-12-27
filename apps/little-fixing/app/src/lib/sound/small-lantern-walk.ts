import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Lantern Walk: plastic on plastic, a match, a lot of feet, and somebody near the back humming. */

/** A little square put down on another one. */
function drawLay(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.07, frequency: 620, slideTo: 480, gain: 0.13, decay: 60 })
  addHush(samples, { at: 0, seconds: 0.03, gain: 0.07, seed: 301, middle: () => 1900, narrow: 1.4, level: away })
}

/** A match, then the lamp catching, and then it is warm. */
function drawLight(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.34, gain: 0.15, seed: 311, middle: through => 3000 - 1500 * through, narrow: 1, level: through => Math.min(1, through * 14) * (1 - through) ** 1.5 })
  for (const [index, hertz] of [262, 392, 494, 659].entries()) {
    addCall(samples, { at: 0.22 + index * 0.11, seconds: 1.5 - index * 0.1, gain: 0.07 - index * 0.008, hertz: () => hertz, overtones: [1, 0.22, 0.08], level: through => Math.min(1, through * 7) * (1 - through) ** 1.6 })
  }
}

/** Turned down, and gone. */
function drawOut(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.2, gain: 0.1, seed: 321, middle: through => 1200 - 700 * through, narrow: 1.2, level: swell })
  addTone(samples, { at: 0.02, seconds: 0.25, frequency: 392, slideTo: 262, gain: 0.08, decay: 12 })
}

/** Twelve people on a path, none of them in step. Each foot is a shade different. */
function feet(samples: Float32Array, seconds: number, gain: number) {
  for (let foot = 0, at = 0.05; at < seconds - 0.2; foot++, at += 0.11 + (foot * 37 % 11) * 0.012) {
    const loud = gain * (0.5 + (foot * 53 % 10) / 20) * Math.min(1, at * 3, (seconds - at) * 1.2)
    addHush(samples, { at, seconds: 0.07, gain: loud, seed: 331 + foot, middle: () => 1400 + (foot * 71 % 9) * 120, narrow: 0.9, level: away })
    addTone(samples, { at, seconds: 0.05, frequency: 120 + (foot % 5) * 9, slideTo: 90, gain: loud * 0.5, decay: 60 })
  }
}

/** Somebody humming, and the rest of the line finding the note. An old sort of tune, slow enough to walk to. */
const TUNE = [[0.2, 294, 0.9], [1.1, 349, 0.45], [1.55, 392, 0.9], [2.45, 349, 0.45], [2.9, 294, 0.9], [3.8, 262, 0.45], [4.25, 294, 1.3]] as const

function hum(samples: Float32Array, at: number, hertz: number, seconds: number, gain: number) {
  addCall(samples, { at, seconds, gain, hertz: through => hertz * (1 + 0.006 * Math.sin(through * seconds * 32)), overtones: [1, 0.34, 0.12, 0.04], level: through => Math.min(1, through * 9) * Math.min(1, (1 - through) * 5) })
}

function drawHum(samples: Float32Array) {
  feet(samples, 5.6, 0.028)
  for (const [at, hertz, seconds] of TUNE) {
    hum(samples, at, hertz, seconds + 0.12, 0.07)
    // Whoever is next in the line has it a moment later, and lower down.
    hum(samples, at + 0.05, hertz / 2, seconds + 0.12, 0.05)
    if (at > 1.5)
      hum(samples, at + 0.03, hertz * 0.75, seconds + 0.1, 0.03)
  }
}

/** The sea against the wall, twelve little clinks along a rail, and nobody saying anything. */
function drawQuay(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 2.4, gain: 0.1, seed: 361, middle: through => 420 + 260 * Math.sin(Math.PI * through), narrow: 0.8, level: swell })
  addHush(samples, { at: 2, seconds: 2.4, gain: 0.08, seed: 362, middle: through => 380 + 260 * Math.sin(Math.PI * through), narrow: 0.8, level: swell })
  for (let hook = 0; hook < 12; hook++)
    addTone(samples, { at: 0.2 + hook * 0.17 + (hook * 31 % 7) * 0.02, seconds: 0.5, frequency: [1175, 1319, 1568, 1760][hook * 7 % 4]!, gain: 0.032, decay: 9 })
  for (const [index, hertz] of [294, 440, 587].entries())
    hum(samples, 2.2 + index * 0.12, hertz, 2.2, 0.04 - index * 0.008)
}

export type LanternSound = 'lantern-lay' | 'lantern-light' | 'lantern-out' | 'lantern-steps' | 'lantern-hum' | 'lantern-quay'

export const LANTERN_DRAWINGS: Readonly<Record<LanternSound, Drawing>> = {
  'lantern-lay': { seconds: 0.08, draw: drawLay },
  'lantern-light': { seconds: 1.8, draw: drawLight },
  'lantern-out': { seconds: 0.3, draw: drawOut },
  'lantern-steps': { seconds: 3.4, draw: samples => feet(samples, 3.4, 0.05) },
  'lantern-hum': { seconds: 5.8, draw: drawHum },
  'lantern-quay': { seconds: 4.6, draw: drawQuay },
}
