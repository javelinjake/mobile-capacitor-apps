import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The short sounds of the two games on the pier. None of them is ever as loud as the click. */

/** A bubble: it goes up as it gets smaller. */
function bubble(samples: Float32Array, at: number, hertz: number, gain: number) {
  addTone(samples, { at, seconds: 0.09, frequency: hertz, slideTo: hertz * 1.7, gain, decay: 44 })
}

/** A duck coming to the hook. It is there to play by ear, so it is soft, and it can be heard. */
function drawDuckBy(samples: Float32Array) {
  bubble(samples, 0, 620, 0.06)
}

/** The hook going into the water. */
function drawHookDip(samples: Float32Array) {
  bubble(samples, 0, 380, 0.13)
  addHush(samples, { at: 0.01, seconds: 0.16, gain: 0.09, seed: 121, middle: through => 1500 - 700 * through, narrow: 1.2, level: away })
  bubble(samples, 0.1, 540, 0.06)
}

/** A rubber duck, squeezed and let go of. */
function drawDuckSqueak(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.13, gain: 0.075, hertz: through => 760 + 420 * through, overtones: [1, 0.5, 0.35, 0.16] })
  addCall(samples, { at: 0.15, seconds: 0.2, gain: 0.065, hertz: through => 1120 - 470 * through, overtones: [1, 0.5, 0.35, 0.16] })
  addHush(samples, { at: 0.13, seconds: 0.12, gain: 0.03, seed: 122, middle: () => 2300, narrow: 0.8 })
}

/** Six notes off a fairground organ, two pipes to each, and the last held on to. */
function drawWinner(samples: Float32Array) {
  const notes = [[0, 523.3], [0.11, 659.3], [0.22, 784], [0.33, 659.3], [0.44, 784], [0.58, 1046.5]] as const
  for (const [at, hertz] of notes) {
    const seconds = at === 0.58 ? 0.62 : 0.15
    for (const [multiple, gain] of [[1, 0.055], [1.006, 0.04]] as const)
      addCall(samples, { at, seconds, gain, hertz: () => hertz * multiple, overtones: [1, 0.45, 0.3, 0.12, 0.08], level: through => Math.min(1, through * 14) * (1 - through) ** 0.7 })
  }
}

/** One notch along the rail. */
function drawClawStep(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.035, frequency: 980, slideTo: 720, gain: 0.07, decay: 130 })
  addTone(samples, { at: 0.02, seconds: 0.05, frequency: 210, slideTo: 170, gain: 0.05, decay: 80 })
}

/** A small motor that has done this ten thousand times, letting out string. */
function drawClawDown(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.72, gain: 0.045, hertz: through => 196 - 40 * through + 3 * Math.sin(through * 90), overtones: [1, 0.55, 0.4, 0.28, 0.16], level: through => Math.min(1, through * 9) * Math.min(1, (1 - through) * 9) })
  for (let tick = 0; tick < 9; tick++)
    addTone(samples, { at: 0.03 + tick * 0.076, seconds: 0.03, frequency: 1500 - tick * 40, gain: 0.02, decay: 150 })
}

/** Three fingers, all at once. */
function drawClawShut(samples: Float32Array) {
  for (const [at, gain] of [[0, 1], [0.03, 0.7], [0.052, 0.5]] as const) {
    addTone(samples, { at, seconds: 0.06, frequency: 1330, slideTo: 990, gain: 0.09 * gain, decay: 85 })
    addTone(samples, { at, seconds: 0.09, frequency: 290, slideTo: 200, gain: 0.11 * gain, decay: 55 })
  }
}

/** A sigh with a soft landing at the end of it. */
function drawClawSlip(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.26, gain: 0.07, hertz: through => 560 * 2 ** (-through * 1.3), overtones: [1, 0.3, 0.12], level: swell })
  addTone(samples, { at: 0.27, seconds: 0.14, frequency: 170, slideTo: 105, gain: 0.17, decay: 36 })
  addHush(samples, { at: 0.27, seconds: 0.08, gain: 0.1, seed: 123, middle: () => 700, narrow: 0.8, level: away })
}

/** Down the chute, round the corner, and up against the little door. */
function drawClawChute(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.34, gain: 0.12, seed: 124, middle: through => 620 + 500 * through, narrow: 1.4 })
  for (const [at, hertz, gain] of [[0.06, 300, 0.08], [0.19, 260, 0.1], [0.36, 190, 0.2], [0.47, 175, 0.08]] as const)
    addTone(samples, { at, seconds: 0.12, frequency: hertz, slideTo: hertz * 0.7, gain, decay: 42 })
}

export type PierSound = 'duck-by' | 'hook-dip' | 'duck-squeak' | 'winner' | 'claw-step' | 'claw-down' | 'claw-shut' | 'claw-slip' | 'claw-chute'

export const PIER_DRAWINGS: Readonly<Record<PierSound, Drawing>> = {
  'duck-by': { seconds: 0.12, draw: drawDuckBy },
  'hook-dip': { seconds: 0.24, draw: drawHookDip },
  'duck-squeak': { seconds: 0.38, draw: drawDuckSqueak },
  'winner': { seconds: 1.25, draw: drawWinner },
  'claw-step': { seconds: 0.09, draw: drawClawStep },
  'claw-down': { seconds: 0.76, draw: drawClawDown },
  'claw-shut': { seconds: 0.19, draw: drawClawShut },
  'claw-slip': { seconds: 0.46, draw: drawClawSlip },
  'claw-chute': { seconds: 0.64, draw: drawClawChute },
}
