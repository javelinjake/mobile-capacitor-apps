import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Regatta: a whistle, a bit of sail, a lot of small water, and a quayside full of people shouting for something they made. */

/** In it goes, off the end of a finger. */
function drawPlop(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.1, frequency: 260, slideTo: 640, gain: 0.17, decay: 26 })
  addTone(samples, { at: 0.12, seconds: 0.06, frequency: 700, slideTo: 1050, gain: 0.06, decay: 44 })
  addHush(samples, { at: 0.02, seconds: 0.26, gain: 0.09, seed: 301, middle: through => 1500 - 700 * through, narrow: 1.2, level: away })
}

/** Brass, on plastic, and the water having something to say about it. */
function drawNut(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.16, frequency: 1318, gain: 0.09, decay: 30 })
  addTone(samples, { at: 0, seconds: 0.1, frequency: 3230, gain: 0.03, decay: 60 })
  addTone(samples, { at: 0, seconds: 0.09, frequency: 240, slideTo: 180, gain: 0.2, decay: 44 })
  addHush(samples, { at: 0.08, seconds: 0.3, gain: 0.08, seed: 311, middle: through => 700 + 400 * Math.sin(through * 9), narrow: 1.3, level: swell })
}

/** A string through a very small ring, and then a flap. */
function drawSail(samples: Float32Array) {
  for (let click = 0; click < 5; click++)
    addTone(samples, { at: click * 0.032, seconds: 0.02, frequency: 1500 + click * 130, gain: 0.05, decay: 150 })
  for (const [at, gain] of [[0.17, 0.2], [0.25, 0.12], [0.31, 0.07]] as const)
    addHush(samples, { at, seconds: 0.07, gain, seed: 321 + Math.round(at * 100), middle: through => 520 - 240 * through, narrow: 0.9, level: away })
}

/** With a pea in it. */
function drawWhistle(samples: Float32Array) {
  const pea = (through: number) => 1960 + 90 * Math.sin(through * 95)
  addCall(samples, { at: 0, seconds: 0.5, gain: 0.055, hertz: pea, overtones: [1, 0.12], level: through => Math.min(1, through * 20) * Math.min(1, (1 - through) * 12) * (0.72 + 0.28 * Math.sin(through * 95)) })
  addHush(samples, { at: 0, seconds: 0.5, gain: 0.03, seed: 331, middle: pea, narrow: 1.6 })
}

/** One little wave, against six little boats. */
function drawLap(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.55, gain: 0.075, seed: 341, middle: through => 480 + 520 * Math.sin(Math.PI * through), narrow: 1.2, level: swell })
  addTone(samples, { at: 0.3, seconds: 0.07, frequency: 420, slideTo: 760, gain: 0.035, decay: 40 })
  addTone(samples, { at: 0.4, seconds: 0.06, frequency: 520, slideTo: 880, gain: 0.025, decay: 46 })
}

/** Somebody saying something with no words in it, from here to there and back down a bit. */
function voice(samples: Float32Array, at: number, seconds: number, from: number, to: number, gain: number) {
  addCall(samples, { at, seconds, gain, hertz: through => from + (to - from) * Math.sin(Math.PI * Math.min(1, through * 0.72)) + 4 * Math.sin(through * 40), overtones: [1, 0.75, 0.45, 0.2, 0.12], level: swell })
}

/** Everybody, all at once, about whoever has just got in front. */
function drawCrowd(samples: Float32Array) {
  for (const [at, from, to, gain] of [[0, 230, 330, 0.026], [0.05, 294, 415, 0.024], [0.09, 174, 262, 0.028], [0.13, 349, 494, 0.018], [0.18, 208, 311, 0.022]] as const)
    voice(samples, at, 0.5 + at, from, to, gain)
  addHush(samples, { at: 0, seconds: 0.75, gain: 0.05, seed: 351, middle: through => 1100 + 500 * Math.sin(Math.PI * through), narrow: 0.8, level: swell })
}

/** You, on your own, through your hands. */
function drawShout(samples: Float32Array) {
  voice(samples, 0, 0.34, 262, 440, 0.06)
  voice(samples, 0.01, 0.34, 264, 443, 0.035)
}

/** Two on the ship’s bell, for the first one in. */
function drawBell(samples: Float32Array) {
  for (const at of [0, 0.24]) {
    for (const [times, gain] of [[1, 0.13], [2.76, 0.05], [5.4, 0.02]] as const)
      addTone(samples, { at, seconds: 0.85, frequency: 932 * times, gain, decay: 5 + times * 2 })
  }
}

export type RegattaSound = 'regatta-plop' | 'regatta-nut' | 'regatta-sail' | 'regatta-whistle' | 'regatta-lap' | 'regatta-crowd' | 'regatta-shout' | 'regatta-bell'

export const REGATTA_DRAWINGS: Readonly<Record<RegattaSound, Drawing>> = {
  'regatta-plop': { seconds: 0.32, draw: drawPlop },
  'regatta-nut': { seconds: 0.4, draw: drawNut },
  'regatta-sail': { seconds: 0.4, draw: drawSail },
  'regatta-whistle': { seconds: 0.52, draw: drawWhistle },
  'regatta-lap': { seconds: 0.57, draw: drawLap },
  'regatta-crowd': { seconds: 0.8, draw: drawCrowd },
  'regatta-shout': { seconds: 0.37, draw: drawShout },
  'regatta-bell': { seconds: 1.1, draw: drawBell },
}
