import type { bonfireGame } from '@ld/little-fixing-core'
import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/**
 * Bonfire Night, heard from the quay, with half a mile of water in between: so a bang is a thump in your chest and not a
 * crack in your ear, and what you mostly hear is about thirty people going “ooh”.
 */

/** How long a thing takes to get up there. It is the same in `fireworks.ts`. */
const CLIMB = 0.95

/** Into the sand, and a tap on the top. */
function drawPut(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.14, gain: 0.16, seed: 401, middle: through => 2100 - 900 * through, narrow: 0.9, level: away })
  addTone(samples, { at: 0.07, seconds: 0.1, frequency: 330, slideTo: 240, gain: 0.13, decay: 40 })
}

function drawTake(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.08, frequency: 240, slideTo: 340, gain: 0.1, decay: 40 })
  addHush(samples, { at: 0.03, seconds: 0.18, gain: 0.13, seed: 402, middle: through => 1300 + 1100 * through, narrow: 0.9, level: swell })
}

/** On its way up, getting quieter as it goes. */
function climb(samples: Float32Array, seed: number, gain = 0.1) {
  addHush(samples, { at: 0, seconds: CLIMB, gain, seed, middle: through => 1100 + 1500 * through, narrow: 1.4, level: through => Math.min(1, through * 9) * (1 - through) ** 0.8 })
}

/** A long way off: the thump, the air it pushed, and the hill saying it again. */
function thump(samples: Float32Array, at: number, gain: number, hertz = 74) {
  addTone(samples, { at, seconds: 0.55, frequency: hertz * 1.5, slideTo: hertz * 0.6, gain, decay: 8 })
  addHush(samples, { at, seconds: 0.6, gain: gain * 0.9, seed: 411, middle: through => 480 - 300 * through, narrow: 0.7, level: away })
  addTone(samples, { at: at + 0.46, seconds: 0.5, frequency: hertz * 1.2, slideTo: hertz * 0.6, gain: gain * 0.24, decay: 9 })
}

/** Everybody on the quay, none of them quite together. `bend` is how far their voices go up before they come down. */
function ooh(samples: Float32Array, at: number, gain: number, bend = 1.18) {
  const voices = [196, 233, 262, 311, 349, 392, 466]
  for (const [index, hertz] of voices.entries()) {
    const seconds = 1.05 + (index * 37 % 5) * 0.09
    addCall(samples, {
      at: at + (index * 53 % 7) * 0.035,
      seconds,
      gain: gain * (hertz > 330 ? 0.7 : 1) / voices.length,
      hertz: through => hertz * (1 + (bend - 1) * Math.sin(Math.PI * Math.min(1, through * 1.25))) * (1 + 0.006 * Math.sin(through * seconds * 34 + index)),
      // An “oo” has hardly anything in it above the first two.
      overtones: [1, 0.55, 0.1, 0.03],
      level: through => Math.min(1, through * 6) * (1 - through) ** 1.3,
    })
  }
}

/** Little ticks, thick to begin with and then thinning out. */
function crackles(samples: Float32Array, from: number, seconds: number, many: number, gain: number) {
  for (let tick = 0; tick < many; tick++) {
    const through = (tick / many) ** 1.25
    const at = from + through * seconds + (tick * 71 % 13) * 0.006
    addHush(samples, { at, seconds: 0.028, gain: gain * (0.5 + (tick * 37 % 10) / 20) * (1 - through * 0.6), seed: 430 + tick % 17, middle: () => 1700 + (tick * 53 % 11) * 190, narrow: 1.5, level: away })
  }
}

function drawRocket(samples: Float32Array) {
  climb(samples, 421)
  thump(samples, CLIMB, 0.34)
  crackles(samples, CLIMB + 0.5, 1.3, 16, 0.05)
  ooh(samples, CLIMB + 0.34, 0.3)
}

function drawWillow(samples: Float32Array) {
  climb(samples, 422, 0.08)
  thump(samples, CLIMB, 0.24, 62)
  addHush(samples, { at: CLIMB + 0.2, seconds: 3.1, gain: 0.07, seed: 423, middle: through => 3300 - 1900 * through, narrow: 1.1, level: through => Math.min(1, through * 5) * (1 - through) ** 1.4 })
  // They take longer over this one, and it goes down at the end instead of up.
  ooh(samples, CLIMB + 0.5, 0.24, 1.08)
  ooh(samples, CLIMB + 1.35, 0.17, 0.9)
}

function drawCrackler(samples: Float32Array) {
  climb(samples, 424)
  thump(samples, CLIMB, 0.17, 84)
  crackles(samples, CLIMB + 0.6, 1.7, 74, 0.13)
  ooh(samples, CLIMB + 1.1, 0.14)
}

function drawFountain(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 3.9, gain: 0.13, seed: 425, middle: through => 2300 + 700 * Math.sin(Math.PI * through), narrow: 0.8, level: through => Math.min(1, through * 5) * Math.min(1, (1 - through) * 3.4) })
  crackles(samples, 0.3, 3, 34, 0.05)
  ooh(samples, 1.1, 0.13, 1.1)
}

/** Round and round, quicker and quicker, and then it runs down. */
function drawWheel(samples: Float32Array) {
  const seconds = 3.9
  const turns = (at: number) => 1.34 * at * Math.min(1, at / 1.6) * 3
  addHush(samples, { at: 0, seconds, gain: 0.17, seed: 426, middle: through => 1700 + 500 * Math.sin(turns(through * seconds) * Math.PI * 2), narrow: 1.2, level: through => (0.62 + 0.38 * Math.sin(turns(through * seconds) * Math.PI * 2)) * Math.min(1, through * 4) * Math.min(1, (1 - through) * 4) })
  ooh(samples, 1.5, 0.13, 1.12)
}

/** Six of them, one at a time: out it comes, and a good while later there it is. */
function drawCandle(samples: Float32Array) {
  for (let star = 0; star < 6; star++) {
    const at = 0.1 + star * 0.62
    addTone(samples, { at, seconds: 0.22, frequency: 130 + star * 9, slideTo: 260 + star * 14, gain: 0.17, decay: 18 })
    addHush(samples, { at, seconds: 0.16, gain: 0.08, seed: 440 + star, middle: () => 900, narrow: 1, level: away })
    addTone(samples, { at: at + 1.2, seconds: 0.4, frequency: [523, 587, 659, 784, 880, 1047][star]!, gain: 0.045, decay: 9 })
    addHush(samples, { at: at + 1.2, seconds: 0.2, gain: 0.06, seed: 450 + star, middle: () => 1500, narrow: 0.9, level: away })
  }
  ooh(samples, 4.3, 0.15)
}

/** All the way up, and stops. Then nothing at all, for longer than you would like. And then somebody claps. */
function drawWhistler(samples: Float32Array) {
  const seconds = 1.7
  addCall(samples, { at: 0, seconds, gain: 0.1, hertz: through => 700 + 1100 * through + 60 * Math.sin(through * seconds * 9), overtones: [1, 0.12], level: through => Math.min(1, through * 12) * Math.min(1, (1 - through) * 14) * (1 - through * 0.5) })
  for (const [index, at] of [2.55, 2.87, 3.17].entries())
    addHush(samples, { at, seconds: 0.09, gain: 0.2 - index * 0.04, seed: 460 + index, middle: () => 1150, narrow: 1.1, level: away })
}

/** The sea, going on as if nothing had happened. */
function drawDark(samples: Float32Array) {
  for (const [index, at] of [0, 1.9].entries())
    addHush(samples, { at, seconds: 2.6, gain: 0.11 - index * 0.02, seed: 470 + index, middle: through => 380 + 240 * Math.sin(Math.PI * through), narrow: 0.8, level: swell })
}

/** One match, a moment when it might not, and then all of it. */
function drawFire(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.35, gain: 0.13, seed: 481, middle: through => 3000 - 1500 * through, narrow: 1, level: through => Math.min(1, through * 14) * (1 - through) ** 1.5 })
  addHush(samples, { at: 0.7, seconds: 1.6, gain: 0.28, seed: 482, middle: through => 240 + 420 * Math.sin(Math.PI * through), narrow: 0.7, level: swell })
  addHush(samples, { at: 1.4, seconds: 3.6, gain: 0.16, seed: 483, middle: () => 300, narrow: 0.6, level: through => Math.min(1, through * 5) * (1 - through) })
  crackles(samples, 1, 3.6, 46, 0.11)
  ooh(samples, 1.5, 0.18, 1.1)
}

export type BonfireSound = 'bonfire-put' | 'bonfire-take' | `bonfire-${bonfireGame.Kind}` | 'bonfire-dark' | 'bonfire-fire'

export const BONFIRE_DRAWINGS: Readonly<Record<BonfireSound, Drawing>> = {
  'bonfire-put': { seconds: 0.2, draw: drawPut },
  'bonfire-take': { seconds: 0.22, draw: drawTake },
  'bonfire-rocket': { seconds: 3.2, draw: drawRocket },
  'bonfire-willow': { seconds: 4.3, draw: drawWillow },
  'bonfire-crackler': { seconds: 3.6, draw: drawCrackler },
  'bonfire-fountain': { seconds: 3.9, draw: drawFountain },
  'bonfire-wheel': { seconds: 3.9, draw: drawWheel },
  'bonfire-candle': { seconds: 5.8, draw: drawCandle },
  'bonfire-whistler': { seconds: 3.4, draw: drawWhistler },
  'bonfire-dark': { seconds: 4.6, draw: drawDark },
  'bonfire-fire': { seconds: 5, draw: drawFire },
}
