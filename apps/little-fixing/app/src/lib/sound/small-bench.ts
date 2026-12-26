import type { Drawing } from './small'
import type { SkillSound } from './small-skills'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'
import { SKILL_DRAWINGS } from './small-skills'

/** The short sounds of the bench: trying a part for size, a first layer, and how a mended thing came out. */

/**
 * A part being wiggled. With no room it creaks and does not move. The more room there is, the further apart the knocks are
 * and the lower they go.
 */
function wiggle(stop: number): Drawing {
  return {
    seconds: 0.5,
    draw(samples) {
      if (stop === 0)
        return addCall(samples, { at: 0, seconds: 0.2, gain: 0.05, hertz: through => 520 + 160 * through, overtones: [1, 0.7, 0.5, 0.4], level: swell })
      const apart = 0.05 + stop * 0.014
      for (let knock = 0; knock < 4; knock++) {
        const at = knock * apart
        const gain = (0.05 + stop * 0.028) * (1 - knock * 0.19)
        addTone(samples, { at, seconds: 0.07, frequency: (1250 - stop * 170) * (knock % 2 ? 0.86 : 1), slideTo: 420, gain, decay: 74 })
        addHush(samples, { at, seconds: 0.02, gain: gain * 0.8, seed: 61 + knock, middle: () => 2100, narrow: 0.8, level: away })
      }
    },
  }
}

/** A little ring dropped on the bench: it goes round on its edge, quicker and quicker, and stops. */
function drawRing(samples: Float32Array) {
  let at = 0
  for (let turn = 0; at < 0.6; turn++) {
    addTone(samples, { at, seconds: 0.05, frequency: 2050 + turn * 34, gain: 0.07 * (1 - at), decay: 80 })
    at += 0.13 * 0.86 ** turn
  }
}

/** One finger on something light: a knob going round by a notch. */
function drawKnob(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.04, frequency: 1500, slideTo: 1050, gain: 0.12, decay: 120 })
}

/** Paper pulled out from under something that is only just holding it. */
function drawPaper(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.04, frequency: 1500, slideTo: 1050, gain: 0.1, decay: 120 })
  addHush(samples, { at: 0.03, seconds: 0.24, gain: 0.13, seed: 71, middle: through => 1700 + 1300 * through, narrow: 1.4 })
}

/** Four notes going up, and the top one rings: the only little tune a job can earn. */
function drawNeat(samples: Float32Array) {
  for (const [index, frequency] of [659.3, 830.6, 987.8, 1318.5].entries()) {
    const at = index * 0.085
    const isTop = index === 3
    addTone(samples, { at, seconds: isTop ? 0.9 : 0.3, frequency, gain: isTop ? 0.11 : 0.08, decay: isTop ? 5 : 13 })
    addTone(samples, { at, seconds: isTop ? 0.7 : 0.2, frequency: frequency * 2.01, gain: isTop ? 0.03 : 0.018, decay: isTop ? 8 : 20 })
  }
}

/** A brass hook coming up, once the click has been heard: a little bell of a thing, and the shine on it. */
function drawBrass(samples: Float32Array) {
  const begins = 0.2
  for (const [index, frequency] of [784, 987.8, 1174.7, 1568].entries())
    addTone(samples, { at: begins + index * 0.07, seconds: 0.35, frequency, gain: 0.07, decay: 11 })
  for (const [multiple, gain, decay] of [[1, 0.1, 3.6], [2.76, 0.026, 6], [5.4, 0.01, 11]] as const)
    addTone(samples, { at: begins + 0.29, seconds: 1.1, frequency: 1568 * multiple, gain, decay })
}

/** It is down, and it is stuck. */
function drawLayerDown(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.12, frequency: 494, gain: 0.1, decay: 24 })
  addTone(samples, { at: 0.1, seconds: 0.2, frequency: 659, gain: 0.1, decay: 16 })
}

/** Plastic coming up off the bed and going round and round, and a sigh at the end of it. */
function drawNest(samples: Float32Array) {
  for (let scrape = 0; scrape < 7; scrape++) {
    const at = scrape * 0.1
    addHush(samples, { at, seconds: 0.13, gain: 0.16 - scrape * 0.012, seed: 81 + scrape, middle: through => 1500 - scrape * 90 + 700 * through, narrow: 2.2 })
  }
  addCall(samples, { at: 0.62, seconds: 0.42, gain: 0.07, hertz: through => 330 - 130 * through, overtones: [1, 0.4, 0.2], level: swell })
}

/** Something too tight going round. */
function drawSqueak(samples: Float32Array) {
  for (const [at, from, gain] of [[0, 1180, 0.055], [0.24, 1010, 0.045]] as const)
    addCall(samples, { at, seconds: 0.2, gain, hertz: through => from + 420 * Math.sin(through * Math.PI * 0.8), overtones: [1, 0.55, 0.42, 0.2, 0.12] })
}

/** Something too loose, whenever anybody goes by. */
function drawRattle(samples: Float32Array) {
  for (let knock = 0; knock < 9; knock++) {
    const at = knock * 0.047 + (knock % 3) * 0.006
    addTone(samples, { at, seconds: 0.05, frequency: knock % 2 ? 1130 : 870, slideTo: 520, gain: 0.1 * (1 - knock / 11), decay: 85 })
  }
}

/** Plastic that has had enough of standing up straight. */
function drawDroop(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.5, gain: 0.09, hertz: through => 300 * 2 ** (-through * 1.1), overtones: [1, 0.35, 0.18] })
}

/** String, plucked. */
function drawTwang(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.4, frequency: 247, slideTo: 236, gain: 0.16, decay: 11 })
  addTone(samples, { at: 0, seconds: 0.25, frequency: 495, slideTo: 470, gain: 0.07, decay: 19 })
  addTone(samples, { at: 0.13, seconds: 0.3, frequency: 220, slideTo: 212, gain: 0.08, decay: 13 })
}

/** A bit that sticks out, catching on something as it goes in. */
function drawCatch(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.09, gain: 0.16, seed: 91, middle: through => 900 + 900 * through, narrow: 1.3 })
  addTone(samples, { at: 0.09, seconds: 0.1, frequency: 390, slideTo: 260, gain: 0.2, decay: 46 })
}

/** A whole print in a second and a half: the nozzle going back and across, quicker and higher all the way up, and a tap. */
function drawWholePrint(samples: Float32Array) {
  const passes = 14
  for (let pass = 0; pass < passes; pass++) {
    const at = pass * 0.096
    const hertz = 262 * 2 ** ([0, 2, 4, 7, 9][pass % 5]! / 12 + Math.floor(pass / 5))
    addCall(samples, { at, seconds: 0.1, gain: 0.05, hertz: through => hertz * (1 + 0.012 * Math.sin(through * 40)), overtones: [1, 0.35, 0.2, 0.1] })
    addHush(samples, { at, seconds: 0.09, gain: 0.035, seed: 101 + pass, middle: () => 1900 + pass * 90, narrow: 1.1 })
  }
  addTone(samples, { at: 1.36, seconds: 0.14, frequency: 980, slideTo: 620, gain: 0.16, decay: 40 })
}

export type BenchSound = `fit-${number}` | 'ring' | 'knob' | 'paper' | 'neat' | 'brass' | 'layer-down' | 'nest' | 'squeak' | 'rattle' | 'droop' | 'twang' | 'catch' | 'whole-print' | SkillSound

export const BENCH_DRAWINGS: Readonly<Record<string, Drawing>> = {
  ...Object.fromEntries([0, 1, 2, 3, 4].map(stop => [`fit-${stop}`, wiggle(stop)])),
  'ring': { seconds: 0.7, draw: drawRing },
  'knob': { seconds: 0.05, draw: drawKnob },
  'paper': { seconds: 0.3, draw: drawPaper },
  'neat': { seconds: 1.2, draw: drawNeat },
  'brass': { seconds: 1.6, draw: drawBrass },
  'layer-down': { seconds: 0.34, draw: drawLayerDown },
  'nest': { seconds: 1.1, draw: drawNest },
  'squeak': { seconds: 0.48, draw: drawSqueak },
  'rattle': { seconds: 0.5, draw: drawRattle },
  'droop': { seconds: 0.52, draw: drawDroop },
  'twang': { seconds: 0.45, draw: drawTwang },
  'catch': { seconds: 0.22, draw: drawCatch },
  'whole-print': { seconds: 1.55, draw: drawWholePrint },
  ...SKILL_DRAWINGS,
}
