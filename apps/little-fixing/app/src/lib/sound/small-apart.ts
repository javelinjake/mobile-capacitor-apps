import type { Drawing } from './small'
import { addTone } from '@ld/game'
import { addCall, addHush, swell } from './draw'

/**
 * The short sounds of taking something to bits. There is one for each way a thing comes off, and then each of the twelve has
 * one of its own, for the one bit of it that could not sound like anything else.
 */

type Part = (samples: Float32Array) => void
function sound(seconds: number, ...parts: Part[]): Drawing {
  return { seconds, draw: samples => parts.forEach(part => part(samples)) }
}

const tone = (at: number, frequency: number, gain: number, decay: number, seconds = 0.12, slideTo = frequency): Part => samples => addTone(samples, { at, seconds, frequency, slideTo, gain, decay })
const breath = (at: number, seconds: number, gain: number, from: number, to = from, seed = 7): Part => samples => addHush(samples, { at, seconds, gain, seed, middle: through => from + (to - from) * through, narrow: 1.2 })
const knock = (at: number, hertz: number, gain: number): Part => samples => addTone(samples, { at, seconds: 0.09, frequency: hertz, slideTo: hertz * 0.6, gain, decay: 55 })
function call(at: number, seconds: number, gain: number, from: number, to: number, overtones: number[] = [1, 0.4, 0.2], level = swell): Part {
  return samples => addCall(samples, { at, seconds, gain, hertz: through => from + (to - from) * through, overtones, level })
}

/** A bell with a crack of a hammer on it. Its overtones are not in tune with it. */
function bell(at: number, hertz: number, gain: number, decay = 5): Part {
  return samples => [[1, 1], [2.01, 0.45], [2.76, 0.3], [5.4, 0.1]].forEach(([multiple, share]) => addTone(samples, { at, seconds: 0.9, frequency: hertz * multiple!, gain: gain * share!, decay: decay * multiple! ** 0.6 }))
}

/** Up and down very fast, so it comes out as a buzz. */
function buzz(at: number, seconds: number, gain: number, hertz: number, wanders: number): Part {
  return samples => addCall(samples, { at, seconds, gain, hertz: through => hertz * (1 + wanders * Math.sin(through * 23)), overtones: [0.5, 1, 0.8, 0.6, 0.5, 0.3, 0.2], level: swell })
}

/** Threads going by, quicker and quicker, and then a small thing let go of. */
const threads: Part = (samples) => {
  for (let turn = 0, at = 0; turn < 9; turn++) {
    addTone(samples, { at, seconds: 0.02, frequency: 1700 + turn * 70, gain: 0.07, decay: 160 })
    addHush(samples, { at, seconds: 0.03, gain: 0.05, seed: 30 + turn, middle: () => 3000, narrow: 1.4 })
    at += 0.052 - turn * 0.003
  }
}

export const APART_DRAWINGS = {
  // How each kind comes away.
  'apart-screw': sound(0.7, threads, tone(0.44, 2900, 0.06, 40), tone(0.52, 2600, 0.04, 50)),
  'apart-panel': sound(0.42, breath(0, 0.3, 0.2, 700, 1500), knock(0.3, 240, 0.22)),
  'apart-clip': sound(0.3, tone(0, 620, 0.2, 60, 0.07, 1500), knock(0.2, 700, 0.1)),
  'apart-spring': sound(1, ...[0, 1, 2, 3, 4, 5, 6].map(turn => call(turn * 0.12, 0.13, 0.09 * (1 - turn * 0.12), 190 + turn * 22, 330 - turn * 14, [1, 0.6, 0.4, 0.3]))),
  'apart-wire': sound(0.4, breath(0, 0.18, 0.12, 1800, 2900, 9), breath(0.17, 0.16, 0.08, 2600, 1500, 10)),
  'apart-gear': sound(0.5, ...[0, 1, 2, 3, 4, 5].map(tooth => tone(tooth * 0.06, 1500 - tooth * 60, 0.08, 110, 0.03)), knock(0.4, 380, 0.14)),
  'apart-bit': sound(0.34, breath(0, 0.12, 0.08, 1200, 1700), knock(0.22, 310, 0.24)),
  'apart-water': sound(0.7, ...[0, 1, 2, 3].map(drop => call(drop * 0.13, 0.12, 0.09, 380 + drop * 60, 820 + drop * 90, [1])), breath(0.3, 0.36, 0.12, 900, 500)),
  'apart-bee': sound(1.4, buzz(0, 1.3, 0.05, 205, 0.09)),
  'apart-creak': sound(0.3, call(0, 0.26, 0.05, 480, 560, [1, 0.7, 0.5, 0.4])),
  // What the bit that failed turns out to be.
  'apart-not': sound(0.4, tone(0, 392, 0.09, 16, 0.2), tone(0.14, 349, 0.09, 14, 0.25)),
  'apart-yes': sound(1.1, ...[523.3, 659.3, 784, 1046.5].map((hertz, index) => tone(index * 0.09, hertz, 0.09, index === 3 ? 5 : 13, index === 3 ? 0.8 : 0.3))),
  // One, two, three as they land, and the lid.
  'apart-jar': sound(1.2, ...[0.33, 0.55, 0.77].flatMap((at, index) => [tone(at, 3100 + index * 240, 0.08, 36, 0.2), tone(at + 0.05, 2700 + index * 240, 0.04, 50)]), knock(0.92, 620, 0.12)),
  // One for each of the twelve.
  'apart-toaster': sound(0.8, knock(0, 420, 0.3), breath(0, 0.09, 0.2, 1400), bell(0.13, 1568, 0.08, 6)),
  'apart-desk-lamp': sound(0.6, tone(0, 2200, 0.12, 120, 0.04), tone(0.09, 1700, 0.12, 120, 0.04), call(0.2, 0.36, 0.025, 1500, 1540, [1, 0.3], through => 1 - through)),
  'apart-cassette-player': sound(1.1, ...[0, 1, 2, 3, 4].map(note => call(note * 0.2, 0.24, 0.06, [392, 440, 494, 392, 330][note]! * (1 - note * 0.07), [392, 440, 494, 392, 330][note]! * (0.93 - note * 0.09), [1, 0.3, 0.3, 0.1]))),
  'apart-wind-up-mouse': sound(0.6, call(0, 0.14, 0.05, 1500, 2300, [1, 0.3]), call(0.2, 0.18, 0.05, 1700, 2600, [1, 0.3]), call(0.42, 0.1, 0.03, 2100, 1700, [1, 0.3])),
  'apart-alarm-clock': sound(1, bell(0, 1760, 0.12), bell(0.05, 1740, 0.05)),
  'apart-electric-whisk': sound(0.9, buzz(0, 0.8, 0.06, 330, 0.04), breath(0, 0.8, 0.05, 1600)),
  'apart-toy-train': sound(0.8, ...[0, 0.24].map(at => call(at, at ? 0.44 : 0.18, 0.07, 660, 640, [1, 0.6, 0.5], through => Math.min(1, through * 12) * Math.min(1, (1 - through) * 7)))),
  'apart-bread-bin': sound(0.6, knock(0, 150, 0.42), knock(0.17, 170, 0.24), knock(0.28, 180, 0.12), knock(0.35, 185, 0.06)),
  'apart-bath-toy': sound(1, ...[0, 1, 2, 3, 4].map(glug => call(glug * 0.17, 0.15, 0.13, 250 - glug * 12, 520 - glug * 40, [1, 0.3]))),
  'apart-reading-light': sound(0.5, breath(0, 0.3, 0.22, 1500, 3800, 12), knock(0.36, 420, 0.1)),
  // Two notes from a very small car.
  'apart-joke-box': sound(0.7, ...[0, 0.24].map(at => call(at, 0.17, 0.08, 523, 523, [0.7, 1, 0.8, 0.5, 0.3], through => Math.min(1, through * 14) * Math.min(1, (1 - through) * 8)))),
  'apart-bee-radio': sound(0.9, breath(0, 0.24, 0.1, 900, 3400, 14), buzz(0.2, 0.6, 0.05, 230, 0.12)),
} satisfies Record<string, Drawing>

export type ApartSound = keyof typeof APART_DRAWINGS
