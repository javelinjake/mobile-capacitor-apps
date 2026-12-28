import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, away, swell } from './draw'

/** The Fete: a string that gets lower as it gets longer, a tape, three rings, a bear, and a very small fairground organ. */

/** From the shortest thing on the cushion to the longest. No wrong notes in it, so sliding up and down is a tune. */
const STRINGS = [784, 698, 659, 587, 523, 494, 440, 392, 349, 330, 294, 262, 247] as const
const STEPS = STRINGS.length - 1

function pluck(hertz: number): Drawing {
  return {
    seconds: 0.2,
    draw(samples) {
      addTone(samples, { at: 0, seconds: 0.19, frequency: hertz, gain: 0.085, decay: 22 })
      addTone(samples, { at: 0, seconds: 0.08, frequency: hertz * 3, gain: 0.02, decay: 50 })
    },
  }
}

/** Out it comes, quicker and quicker, and a tap as the end meets the end. */
function drawTape(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.75, gain: 0.14, seed: 201, middle: through => 1300 + 1700 * through, narrow: 1.4, level: through => 0.3 + 0.7 * through })
  for (let mark = 0; mark < 16; mark++)
    addTone(samples, { at: 0.72 * (mark / 16) ** 0.8, seconds: 0.02, frequency: 2400 + mark * 60, gain: 0.03, decay: 170 })
  addTone(samples, { at: 0.76, seconds: 0.09, frequency: 620, slideTo: 420, gain: 0.2, decay: 50 })
}

/** Off it goes, round and round. */
function drawThrow(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.5, gain: 0.2, seed: 211, middle: through => 500 + 900 * Math.sin(Math.PI * through) + 160 * Math.sin(through * 38), narrow: 1.7 })
}

/** Over the peg, and down it, rattling quicker and quicker until it lies flat. */
function drawOver(samples: Float32Array) {
  addTone(samples, { at: 0, seconds: 0.12, frequency: 880, slideTo: 760, gain: 0.2, decay: 34 })
  for (let tap = 0, at = 0.09; tap < 9; tap++, at += 0.085 * 0.8 ** tap + 0.012)
    addTone(samples, { at, seconds: 0.07, frequency: tap % 2 ? 1175 : 1047, gain: 0.13 * 0.86 ** tap, decay: 60 })
}

/** On the mat, twice, and then along it on its edge. */
function drawMiss(samples: Float32Array) {
  for (const [at, gain] of [[0, 0.24], [0.15, 0.13], [0.25, 0.07]] as const)
    addTone(samples, { at, seconds: 0.1, frequency: 300, slideTo: 210, gain, decay: 42 })
  addHush(samples, { at: 0.25, seconds: 0.35, gain: 0.07, seed: 221, middle: through => 900 - 400 * through, narrow: 1.5, level: away })
}

/** What a bear says when it has been leant on: down, and up again at the end, as if it was a question. */
function drawBear(samples: Float32Array) {
  addCall(samples, { at: 0, seconds: 0.42, gain: 0.07, hertz: through => 196 - 60 * Math.sin(Math.PI * through) + 24 * through + 5 * Math.sin(through * 90), overtones: [1, 0.7, 0.5, 0.35, 0.2, 0.1], level: swell })
}

/** A pencil, on a label. */
function drawLabel(samples: Float32Array) {
  for (let stroke = 0; stroke < 4; stroke++)
    addHush(samples, { at: stroke * 0.065, seconds: 0.055, gain: 0.09, seed: 231 + stroke, middle: () => 2300 + (stroke % 2) * 500, narrow: 1.1 })
}

/** A thumb under the flap, and the card coming out. */
function drawEnvelope(samples: Float32Array) {
  addHush(samples, { at: 0, seconds: 0.4, gain: 0.17, seed: 241, middle: through => 1500 + 1500 * through + 300 * Math.sin(through * 60), narrow: 1, level: through => 0.4 + 0.6 * through })
  addHush(samples, { at: 0.46, seconds: 0.2, gain: 0.1, seed: 242, middle: through => 2600 - 700 * through, narrow: 0.9 })
}

/** Some notes on an organ about the size of a biscuit tin. */
function organ(notes: readonly (readonly [at: number, seconds: number, hertz: number])[], gain: number): (samples: Float32Array) => void {
  return (samples) => {
    for (const [at, seconds, hertz] of notes) {
      const level = (through: number) => Math.min(1, through * 18) * Math.min(1, (1 - through) * 9)
      addCall(samples, { at, seconds, gain, hertz: through => hertz * (1 + 0.006 * Math.sin(through * seconds * 42)), overtones: [1, 0.45, 0.6, 0.18, 0.2], level })
      addCall(samples, { at, seconds, gain: gain * 0.35, hertz: () => hertz * 2.003, overtones: [1, 0.2], level })
    }
  }
}

/** Oom, pah, pah, and there is your rosette. */
const drawWon = organ([[0, 0.16, 392], [0.17, 0.12, 523], [0.3, 0.12, 659], [0.44, 0.14, 587], [0.59, 0.5, 784], [0.59, 0.5, 523]], 0.05)
/** The end of the same tune, and nobody minds. */
const drawLost = organ([[0, 0.18, 440], [0.2, 0.18, 392], [0.42, 0.42, 330], [0.42, 0.42, 262]], 0.045)

export type FeteSound = `fete-string-${number}` | 'fete-tape' | 'fete-throw' | 'fete-over' | 'fete-miss' | 'fete-bear' | 'fete-label' | 'fete-envelope' | 'fete-won' | 'fete-lost'

/** The note for something that is this much of the way from the shortest to the longest, from 0 to 1. */
export const stringAt = (through: number): FeteSound => `fete-string-${Math.max(0, Math.min(STEPS, Math.round(through * STEPS)))}`

export const FETE_DRAWINGS: Readonly<Record<string, Drawing>> = {
  ...Object.fromEntries(STRINGS.map((hertz, step) => [`fete-string-${step}`, pluck(hertz)])),
  'fete-tape': { seconds: 0.9, draw: drawTape },
  'fete-throw': { seconds: 0.52, draw: drawThrow },
  'fete-over': { seconds: 0.75, draw: drawOver },
  'fete-miss': { seconds: 0.62, draw: drawMiss },
  'fete-bear': { seconds: 0.45, draw: drawBear },
  'fete-label': { seconds: 0.3, draw: drawLabel },
  'fete-envelope': { seconds: 0.7, draw: drawEnvelope },
  'fete-won': { seconds: 1.12, draw: drawWon },
  'fete-lost': { seconds: 0.9, draw: drawLost },
}
