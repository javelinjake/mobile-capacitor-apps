import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The sounds of the three skills past the harbour: laying a part down and bending it, drawing one, and gears. */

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

/** A pencil along a ruler, on paper. */
function drawPencil(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.16, gain: 0.13, seed: 141, middle: through => 2300 + 700 * through, narrow: 1.1, level: swell })
  addTone(samples, { at: 0, seconds: 0.03, frequency: 1300, slideTo: 1000, gain: 0.05, decay: 130 })
}

/** A rubber, there and back. */
function drawRubber(samples: Float32Array) {
  for (const [index, middle] of [900, 1150].entries())
    addHush(samples, { at: index * 0.1, seconds: 0.09, gain: 0.13, seed: 151 + index, middle: () => middle, narrow: 1, level: swell })
}

/** A plastic gear against its neighbours, lifted out or dropped in: two little clacks. */
function clack([first, second]: readonly [number, number], gain: number): Drawing {
  return {
    seconds: 0.12,
    draw(samples) {
      addTone(samples, { at: 0, seconds: 0.05, frequency: first, slideTo: first * 0.8, gain, decay: 90 })
      addTone(samples, { at: 0.05, seconds: 0.06, frequency: second, slideTo: second * 0.75, gain: gain * 0.9, decay: 80 })
    },
  }
}

/** It does not go on: teeth on teeth. */
function drawGearClash(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.12, gain: 0.2, seed: 161, middle: () => 1500, narrow: 1.3, level: swell })
  addTone(samples, { at: 0.02, seconds: 0.1, frequency: 230, slideTo: 170, gain: 0.14, decay: 30 })
}

/** Teeth going by, for as long as they do. It picks up, and runs down again at the end. */
function drawGearsTurn(samples: Float32Array) {
  const [picksUp, runsDown, ends] = [0.4, 3, 3.9]
  for (let at = 0.05, tooth = 0; at < ends; tooth++) {
    const speed = Math.min(1, 0.35 + at / picksUp * 0.65, 0.22 + 0.78 * (ends - at) / (ends - runsDown))
    addTone(samples, { at, seconds: 0.03, frequency: tooth % 4 ? 880 : 1040, slideTo: 640, gain: 0.05 * Math.min(1, speed + 0.2), decay: 120 })
    at += 0.095 / speed
  }
}

/** It goes a tooth or two, and stops dead, and strains. */
function drawGearsStick(samples: Float32Array) {
  addTone(samples, { at: 0.05, seconds: 0.03, frequency: 880, slideTo: 640, gain: 0.07, decay: 120 })
  addTone(samples, { at: 0.16, seconds: 0.03, frequency: 1040, slideTo: 640, gain: 0.08, decay: 120 })
  addTone(samples, { at: 0.24, seconds: 0.22, frequency: 170, slideTo: 120, gain: 0.26, decay: 18 })
  for (let knock = 0; knock < 8; knock++)
    addHush(samples, { at: 0.34 + knock * 0.09, seconds: 0.05, gain: 0.09, seed: 171 + knock, middle: () => 700, narrow: 1, level: swell })
}

/** A ratchet let go: four clicks, each lower and later than the last. */
function drawWrongWay(samples: Float32Array) {
  for (const [index, at] of [0, 0.09, 0.2, 0.34].entries())
    addTone(samples, { at, seconds: 0.05, frequency: 1180 * 0.8 ** index, slideTo: 700 * 0.8 ** index, gain: 0.12, decay: 80 })
}

export type SkillSound = 'lay-down' | 'springs-back' | 'ping' | 'pencil' | 'rubber' | 'gear-up' | 'gear-down' | 'gear-on' | 'gear-clash' | 'gears-turn' | 'gears-stick' | 'wrong-way'

export const SKILL_DRAWINGS: Readonly<Record<SkillSound, Drawing>> = {
  'lay-down': { seconds: 0.08, draw: drawLayDown },
  'springs-back': { seconds: 0.92, draw: drawSpringsBack },
  'ping': { seconds: 0.84, draw: drawPing },
  'pencil': { seconds: 0.17, draw: drawPencil },
  'rubber': { seconds: 0.2, draw: drawRubber },
  'gear-up': clack([520, 760], 0.1),
  'gear-down': clack([640, 430], 0.1),
  'gear-on': clack([980, 1320], 0.14),
  'gear-clash': { seconds: 0.16, draw: drawGearClash },
  'gears-turn': { seconds: 4, draw: drawGearsTurn },
  'gears-stick': { seconds: 1.1, draw: drawGearsStick },
  'wrong-way': { seconds: 0.42, draw: drawWrongWay },
}
