import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** Christmas dinner: crackers, bits of paper, and about twenty people being sorry they asked. */

/** Card, being asked to do something it was made to do. A bit higher every time. */
function drawTug(samples: Float32Array, seed: number, high: number) {
  for (let creak = 0; creak < 5; creak++)
    addHush(samples, { at: creak * 0.045 + (creak * 37 % 5) * 0.006, seconds: 0.05, gain: 0.15 + creak * 0.02, seed: seed + creak, middle: () => (720 + creak * 130) * high, narrow: 2.2, level: away })
  addTone(samples, { at: 0.02, seconds: 0.24, frequency: 150 * high, slideTo: 205 * high, gain: 0.06, decay: 9 })
}

/** Small, and mostly surprise. Then the bits come down. */
function drawBang(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.09, gain: 0.34, seed: 611, middle: through => 1900 - 900 * through, narrow: 0.7, level: away })
  addTone(samples, { at: 0, seconds: 0.16, frequency: 210, slideTo: 90, gain: 0.22, decay: 22 })
  for (let bit = 0; bit < 9; bit++)
    addHush(samples, { at: 0.14 + bit * 0.055 + (bit * 53 % 7) * 0.008, seconds: 0.05, gain: 0.07 * (1 - bit / 12), seed: 620 + bit, middle: () => 2300 + (bit * 71 % 9) * 190, narrow: 1.6, level: away })
}

/** Unfolding something about as big as a stamp. */
function drawPaper(samples: Float32Array) {
  for (const [index, at] of [0, 0.12, 0.21].entries())
    addHush(samples, { at, seconds: 0.13, gain: 0.13, seed: 640 + index, middle: through => 2500 - 700 * through + index * 200, narrow: 0.9, level: swell })
}

/** Everybody at once, starting somewhere near the same place and going down, and then further down. */
const VOICES = [147, 175, 196, 220, 262, 294, 330, 392]
function chorus(samples: Float32Array, { seconds, gain, bend }: { seconds: number, gain: number, bend: (through: number) => number }) {
  for (const [index, hertz] of VOICES.entries()) {
    const long = seconds * (0.82 + (index * 37 % 5) * 0.045)
    addCall(samples, {
      at: (index * 53 % 7) * 0.03,
      seconds: long,
      gain: gain * (hertz > 300 ? 0.65 : 1) / VOICES.length,
      hertz: through => hertz * bend(through) * (1 + 0.007 * Math.sin(through * long * 31 + index)),
      // An “oh”, which is rounder than an “ah” and wider than an “oo”.
      overtones: [1, 0.75, 0.4, 0.12, 0.05],
      level: through => Math.min(1, through * 7) * (1 - through) ** 0.9,
    })
  }
}
const drawGroan = (samples: Float32Array) => chorus(samples, { seconds: 1.75, gain: 0.5, bend: through => 1.06 - 0.36 * through ** 0.8 })
/** One person agreeing, and then somebody else. */
function drawHm(samples: Float32Array) {
  for (const [index, hertz] of [165, 220].entries())
    addCall(samples, { at: index * 0.34, seconds: 0.42, gain: 0.17, hertz: through => hertz * (1 + 0.09 * Math.sin(Math.PI * through)), overtones: [1, 0.35, 0.08], level: swell })
}
/** “Eh?” */
const drawWhat = (samples: Float32Array) => chorus(samples, { seconds: 0.62, gain: 0.48, bend: through => 0.94 + 0.34 * through ** 2 })

/** The lights go, there is a small blue whoosh, and a tune comes in with it that everybody knows one line of. */
function drawPudding(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.05, frequency: 900, slideTo: 500, gain: 0.12, decay: 60 })
  addHush(samples, { at: 0.2, seconds: 1.1, gain: 0.15, seed: 661, middle: through => 380 + 700 * Math.sin(Math.PI * through), narrow: 0.8, level: swell })
  for (const [index, hertz] of [392, 523, 494, 523, 587, 659].entries()) {
    addTone(samples, { at: 0.75 + index * 0.24, seconds: 0.6, frequency: hertz, gain: 0.1, decay: 6 })
    addTone(samples, { at: 0.75 + index * 0.24, seconds: 0.25, frequency: hertz * 2.76, gain: 0.018, decay: 16 })
  }
}

export type ChristmasSound = 'dinner-tug-1' | 'dinner-tug-2' | 'dinner-bang' | 'dinner-paper' | 'dinner-groan' | 'dinner-hm' | 'dinner-what' | 'dinner-pudding'

export const CHRISTMAS_DRAWINGS: Readonly<Record<ChristmasSound, Drawing>> = {
  'dinner-tug-1': { seconds: 0.4, draw: samples => drawTug(samples, 600, 1) },
  'dinner-tug-2': { seconds: 0.4, draw: samples => drawTug(samples, 605, 1.25) },
  'dinner-bang': { seconds: 0.8, draw: drawBang },
  'dinner-paper': { seconds: 0.4, draw: drawPaper },
  'dinner-groan': { seconds: 2, draw: drawGroan },
  'dinner-hm': { seconds: 0.9, draw: drawHm },
  'dinner-what': { seconds: 0.9, draw: drawWhat },
  'dinner-pudding': { seconds: 2.7, draw: drawPudding },
}
