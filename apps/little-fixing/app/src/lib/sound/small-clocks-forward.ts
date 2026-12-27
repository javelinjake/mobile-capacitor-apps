import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addHush, away, swell } from './draw'

/** The Clocks Go Forward: ten clocks, none of them alike, and the sound of one being right. */

/** A tooth going past a tooth: a hand being turned, a handle, an alarm clock changing its mind. */
function drawTick(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.02, gain: 0.15, seed: 501, middle: () => 2400, narrow: 0.5, level: away })
  addTone(samples, { at: 0, seconds: 0.05, frequency: 880, gain: 0.1, decay: 80 })
  addTone(samples, { at: 0.05, seconds: 0.05, frequency: 660, gain: 0.08, decay: 80 })
}

/** The cooker, agreeing. It only knows the one note. */
function drawBeep(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.11, frequency: 988, gain: 0.13, decay: 7 })
}

/** “Cuckoo”, on two small wooden pipes, with a bit of breath in it. */
function drawCuckoo(samples: Float32Array) {
  for (const [at, hertz, seconds] of [[0, 784, 0.16], [0.19, 622, 0.24]] as const) {
    addTone(samples, { at, seconds, frequency: hertz, gain: 0.2, decay: 6 })
    addTone(samples, { at, seconds, frequency: hertz * 2, gain: 0.03, decay: 9 })
    addHush(samples, { at, seconds: 0.05, gain: 0.08, seed: 511, middle: () => hertz * 2, narrow: 0.6, level: away })
  }
}

/** A board of flaps going round until it finds something it likes. */
function drawFlaps(samples: Float32Array) {
  for (let flap = 0; flap < 9; flap++) {
    const at = flap * 0.045 + (flap > 6 ? (flap - 6) * 0.035 : 0)
    addHush(samples, { at, seconds: 0.03, gain: 0.2, seed: 520 + flap, middle: () => 1500 - flap * 40, narrow: 0.7, level: away })
    addTone(samples, { at, seconds: 0.03, frequency: 240 + flap % 2 * 30, gain: 0.12, decay: 70 })
  }
}

/** One wave, all the way up and all the way back. */
function drawWave(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.9, gain: 0.3, seed: 531, middle: through => 380 + 700 * through, narrow: 1.2, level: swell })
  addHush(samples, { at: 0.6, seconds: 0.8, gain: 0.16, seed: 532, middle: through => 1300 - 700 * through, narrow: 1, level: swell })
}

/** Not that. Two notes going down, the way a clock would shake its head. */
function drawNo(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.16, frequency: 330, slideTo: 311, gain: 0.16, decay: 13 })
  addTone(samples, { at: 0.15, seconds: 0.26, frequency: 247, slideTo: 233, gain: 0.16, decay: 10 })
}

/** An hour on: a small chime, and then the bigger one that was waiting for it. */
function drawOn(samples: Float32Array) {
  for (const [at, hertz, gain] of [[0, 659, 0.13], [0.16, 784, 0.13], [0.32, 523, 0.17], [0.32, 1047, 0.05]] as const)
    addTone(samples, { at, seconds: 0.9, frequency: hertz, gain, decay: 4.5 })
}

/** All of them, all over the village, very nearly together. */
function drawAll(samples: Float32Array) {
  for (const [index, hertz] of [523, 659, 392, 784, 587, 698, 440, 880, 523].entries()) {
    const at = [0, 0.1, 0.16, 0.31, 0.37, 0.52, 0.58, 0.74, 1.02][index]!
    addTone(samples, { at, seconds: 1.1, frequency: hertz, gain: 0.09, decay: 3.6 })
  }
}

export type ClockSound = 'clock-tick' | 'clock-beep' | 'clock-cuckoo' | 'clock-flaps' | 'clock-wave' | 'clock-no' | 'clock-on' | 'clock-all'

export const CLOCK_DRAWINGS: Readonly<Record<ClockSound, Drawing>> = {
  'clock-tick': { seconds: 0.12, draw: drawTick },
  'clock-beep': { seconds: 0.14, draw: drawBeep },
  'clock-cuckoo': { seconds: 0.46, draw: drawCuckoo },
  'clock-flaps': { seconds: 0.55, draw: drawFlaps },
  'clock-wave': { seconds: 1.45, draw: drawWave },
  'clock-no': { seconds: 0.44, draw: drawNo },
  'clock-on': { seconds: 1.25, draw: drawOn },
  'clock-all': { seconds: 2.15, draw: drawAll },
}
