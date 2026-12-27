import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Long Table: a row you can hear is level, a marble, and the gravy. */

/** How far below level a top is, in rings, from 4 below to 1 above and more. Every top as high as the next plays the same note. */
const LOWEST = -4
const HIGHEST = 4
/** A scale with no wrong notes in it, up from the A below middle C. */
const NOTES = [220, 247, 277, 330, 370, 440, 494, 554, 660]

/** Knuckles on a table top. The higher it stands, the higher the note. */
function knock(step: number): Drawing {
  const hertz = NOTES[step]!
  return {
    seconds: 0.4,
    draw(samples) {
      addTone(samples, { at: 0, seconds: 0.38, frequency: hertz, gain: 0.17, decay: 12 })
      addTone(samples, { at: 0, seconds: 0.2, frequency: hertz * 2.76, gain: 0.035, decay: 26 })
      addTone(samples, { at: 0, seconds: 0.05, frequency: 190, slideTo: 120, gain: 0.16, decay: 70 })
    },
  }
}

/** Glass on wood: slow, quicker, slow, and round and round where it stops. */
function drawMarble(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.85, gain: 0.1, seed: 141, middle: through => 700 + 500 * Math.sin(Math.PI * through), narrow: 1.6 })
  let at = 0.03
  for (let turn = 0; at < 0.8; turn++) {
    addTone(samples, { at, seconds: 0.03, frequency: 1500 + (turn % 3) * 120, gain: 0.03, decay: 130 })
    at += 0.075 - 0.035 * Math.sin(Math.PI * at / 0.85)
  }
}

/** A jug going along a table on its own, and the one drip. */
function drawJug(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 1.5, gain: 0.15, seed: 151, middle: through => 520 - 180 * through, narrow: 1.2, level: through => Math.min(1, through * 9) * (1 - through) })
  for (let drip = 0; drip < 3; drip++)
    addCall(samples, { at: 1.1 + drip * 0.16, seconds: 0.09, gain: 0.08 - drip * 0.018, hertz: through => 420 + 380 * through, overtones: [1, 0.2], level: swell })
}

/** It has gone over. Nobody is hurt. */
function drawGlug(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.14, frequency: 300, slideTo: 170, gain: 0.24, decay: 34 })
  for (let gulp = 0; gulp < 6; gulp++)
    addCall(samples, { at: 0.12 + gulp * 0.13, seconds: 0.12, gain: 0.1 * (1 - gulp / 9), hertz: through => 230 - gulp * 14 + 150 * through, overtones: [1, 0.5, 0.2], level: swell })
}

/** Forty people, at the far end of a quay, very pleased about a jug. */
function drawCheer(samples: Float32Array) {
  for (let voice = 0; voice < 7; voice++) {
    const [at, hertz] = [0.02 * ((voice * 5) % 7), 250 + voice * 47]
    addCall(samples, { at, seconds: 1.1, gain: 0.026, hertz: through => hertz * (1 + 0.32 * Math.sin(Math.PI * Math.min(1, through * 1.3)) + 0.012 * Math.sin(through * 40 + voice)), overtones: [1, 0.7, 0.5, 0.24, 0.12], level: through => Math.min(1, through * 8) * (1 - through) ** 0.8 })
  }
  for (let clap = 0; clap < 22; clap++)
    addHush(samples, { at: 0.35 + clap * 0.045 + (clap % 3) * 0.011, seconds: 0.05, gain: 0.11 * (1 - clap / 26), seed: 160 + clap, middle: () => 1300 + (clap % 5) * 210, narrow: 0.9, level: away })
}

/** Which note a top plays, from how many rings it stands above the one that stands highest by itself. */
export const knockAt = (top: number): `table-${number}` => `table-${Math.max(LOWEST, Math.min(HIGHEST, top)) - LOWEST}`

export type LongTableSound = `table-${number}` | 'marble' | 'gravy-jug' | 'gravy-over' | 'cheer'

export const LONG_TABLE_DRAWINGS: Readonly<Record<string, Drawing>> = {
  ...Object.fromEntries(NOTES.map((_, step) => [`table-${step}`, knock(step)])),
  'marble': { seconds: 0.9, draw: drawMarble },
  'gravy-jug': { seconds: 1.6, draw: drawJug },
  'gravy-over': { seconds: 0.95, draw: drawGlug },
  'cheer': { seconds: 1.6, draw: drawCheer },
}
