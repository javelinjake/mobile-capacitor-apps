import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away, swell } from './draw'

/** The Egg Hunt: something small being put down very quietly, and three people who cannot do anything quietly. */

/** From one place to the next: a tiptoe. */
function drawStep(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.05, frequency: 520, slideTo: 460, gain: 0.07, decay: 46 })
}

/** Down it goes, into leaves or on to a ledge, and then a small tap as it settles. */
function drawHide(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.16, gain: 0.14, seed: 501, middle: through => 2100 - 900 * through, narrow: 0.8, level: swell })
  addTone(samples, { at: 0.12, seconds: 0.09, frequency: 880, slideTo: 820, gain: 0.16, decay: 34 })
  addTone(samples, { at: 0.21, seconds: 0.07, frequency: 988, gain: 0.08, decay: 40 })
}

/** Three goes at settling, each lower down than the last. It is never going to stay there. */
function drawBounce(samples: Float32Array) {
  for (const [at, hertz, gain] of [[0, 300, 0.2], [0.17, 360, 0.15], [0.29, 420, 0.1]] as const)
    addTone(samples, { at, seconds: 0.13, frequency: hertz, slideTo: hertz * 1.7, gain, decay: 18 })
}

/** Back in the box, with the others. */
function drawBack(samples: Float32Array) {
  for (const [at, hertz] of [[0, 784], [0.07, 698], [0.14, 740]] as const)
    addTone(samples, { at, seconds: 0.08, frequency: hertz, gain: 0.11, decay: 32 })
}

/** Somebody setting off at a run, in good shoes. */
function drawOff(samples: Float32Array) {
  for (let foot = 0; foot < 6; foot++)
    addHush(samples, { at: foot * 0.085, seconds: 0.05, gain: 0.2 - foot * 0.022, seed: 520 + foot, middle: () => foot % 2 === 0 ? 720 : 860, narrow: 0.9, level: away })
}

/** Straight past it. Two notes with a question mark after them. */
function drawPast(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.16, frequency: 392, slideTo: 380, gain: 0.13, decay: 13 })
  addTone(samples, { at: 0.17, seconds: 0.24, frequency: 370, slideTo: 440, gain: 0.13, decay: 10 })
}

/** Found: a pop, and somebody telling the whole street. */
function drawFound(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.07, frequency: 300, slideTo: 720, gain: 0.2, decay: 26 })
  for (const [at, hertz] of [[0.08, 784], [0.16, 1047], [0.24, 1319]] as const)
    addTone(samples, { at, seconds: 0.34, frequency: hertz, gain: 0.12, decay: 9 })
}

/** All back at the rug, and one still out there. The last note never quite arrives. */
function drawOver(samples: Float32Array) {
  for (const [at, hertz] of [[0, 523], [0.13, 659], [0.26, 784], [0.39, 659], [0.56, 988]] as const)
    addTone(samples, { at, seconds: 0.55, frequency: hertz, gain: 0.1, decay: 6 })
}

export type EggSound = 'egg-step' | 'egg-hide' | 'egg-bounce' | 'egg-back' | 'egg-off' | 'egg-past' | 'egg-found' | 'egg-over'

export const EGG_DRAWINGS: Readonly<Record<EggSound, Drawing>> = {
  'egg-step': { seconds: 0.06, draw: drawStep },
  'egg-hide': { seconds: 0.3, draw: drawHide },
  'egg-bounce': { seconds: 0.44, draw: drawBounce },
  'egg-back': { seconds: 0.24, draw: drawBack },
  'egg-off': { seconds: 0.5, draw: drawOff },
  'egg-past': { seconds: 0.44, draw: drawPast },
  'egg-found': { seconds: 0.6, draw: drawFound },
  'egg-over': { seconds: 1.15, draw: drawOver },
}
