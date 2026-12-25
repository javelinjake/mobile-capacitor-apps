import { addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'
import { NUT_CLICKS } from '@ld/two-point-two-core'

/** The clicks of the gun, each a note above the last: a nut coming loose goes down them and one going tight goes up. */
const clickName = (index: number) => `click-${index}` as const
export type Click = ReturnType<typeof clickName>
export const CLICKS = Array.from({ length: NUT_CLICKS }, (_, index) => clickName(index))

/** The other short sounds, each drawn in numbers. There are no sound files in this game. */
const SHAPES = { arrive, clank, tooSoon, loose, whip, thud, tight, drop, leave, bounce, cheer }
export type OneShot = keyof typeof SHAPES | Click
export const ONE_SHOTS: OneShot[] = [...Object.keys(SHAPES) as (keyof typeof SHAPES)[], ...CLICKS]

const silence = (seconds: number) => new Float32Array(Math.ceil(seconds * SYNTH_SAMPLE_RATE))

interface Rush {
  seed: number
  at?: number
  seconds: number
  gain: number
  /** How much of the sharpness is taken off, from 0 to nearly 1. */
  dullness: number
  /** The part of it spent getting louder. */
  rise: number
}

/** Hiss, with its top taken off, that swells and dies. */
function addRush(samples: Float32Array, { seed, at = 0, seconds, gain, dullness, rise }: Rush) {
  const noise = synthNoise(seed)
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let last = 0
  for (let index = 0; index < count && from + index < samples.length; index++) {
    last = last * dullness + noise() * (1 - dullness)
    const part = index / count
    const swell = part < rise ? part / rise : ((1 - part) / (1 - rise)) ** 2
    samples[from + index]! += last * swell * gain
  }
}

/** Notes that do not belong together, which is what makes something sound like metal. */
const METAL = [1, 2.76, 5.4]

function addMetal(samples: Float32Array, { at = 0, frequency, gain, decay }: { at?: number, frequency: number, gain: number, decay: number }) {
  METAL.forEach((times, index) => addTone(samples, { at, seconds: 0.5, frequency: frequency * times, gain: gain / (index + 1.5), decay: decay * (1 + index * 0.6) }))
}

interface Engine {
  from: number
  to: number
  seconds: number
  gain: number
  /** Whether it is coming, and so getting louder, or going. */
  isComing: boolean
}

/** An engine is a note with a lot of its own echoes on top, sliding. */
function addEngine(samples: Float32Array, { from, to, seconds, gain, isComing }: Engine) {
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  let turns = 0
  for (let index = 0; index < count && index < samples.length; index++) {
    const part = index / count
    turns += (from + (to - from) * part) / SYNTH_SAMPLE_RATE
    const angle = 2 * Math.PI * turns
    const voice = Math.sin(angle) + 0.7 * Math.sin(2 * angle + 0.4) + 0.5 * Math.sin(3 * angle) + 0.35 * Math.sin(4.02 * angle) + 0.2 * Math.sin(6 * angle)
    const swell = isComing ? part ** 1.6 * Math.min(1, (1 - part) * 12) : Math.min(1, part * 10) * (1 - part) ** 1.5
    samples[index]! += voice * swell * gain
  }
}

/** In it comes, and its tyres complain about stopping. */
function arrive(): Float32Array {
  const samples = silence(1.05)
  addEngine(samples, { from: 240, to: 92, seconds: 0.95, gain: 0.2, isComing: true })
  addTone(samples, { at: 0.74, seconds: 0.24, frequency: 1180, slideTo: 940, gain: 0.09, decay: 4 })
  addTone(samples, { at: 0.74, seconds: 0.24, frequency: 1230, slideTo: 1010, gain: 0.07, decay: 4 })
  return samples
}

/** The jack going under. */
function clank(): Float32Array {
  const samples = silence(0.4)
  addMetal(samples, { frequency: 310, gain: 0.42, decay: 16 })
  addTone(samples, { at: 0, seconds: 0.2, frequency: 120, slideTo: 70, gain: 0.5, decay: 20 })
  return samples
}

function tooSoon(): Float32Array {
  const samples = silence(0.4)
  addTone(samples, { at: 0, seconds: 0.16, frequency: 175, gain: 0.4, decay: 6 })
  addTone(samples, { at: 0.18, seconds: 0.2, frequency: 140, gain: 0.4, decay: 6 })
  return samples
}

/** The nut giving up. */
function loose(): Float32Array {
  const samples = silence(0.3)
  addMetal(samples, { frequency: 520, gain: 0.3, decay: 18 })
  addTone(samples, { at: 0, seconds: 0.2, frequency: 420, slideTo: 210, gain: 0.3, decay: 12 })
  return samples
}

/** A tyre going past an ear. */
function whip(): Float32Array {
  const samples = silence(0.24)
  addRush(samples, { seed: 9, seconds: 0.22, gain: 0.9, dullness: 0.55, rise: 0.35 })
  return samples
}

/** A tyre going on. */
function thud(): Float32Array {
  const samples = silence(0.3)
  addTone(samples, { at: 0, seconds: 0.28, frequency: 105, slideTo: 58, gain: 0.8, decay: 15 })
  addRush(samples, { seed: 21, seconds: 0.08, gain: 0.9, dullness: 0.8, rise: 0.05 })
  return samples
}

/** Green. It has to be told from the clicks before it with your eyes shut. */
function tight(): Float32Array {
  const samples = silence(0.5)
  addTone(samples, { at: 0, seconds: 0.45, frequency: 1318, gain: 0.32, decay: 9 })
  addTone(samples, { at: 0, seconds: 0.45, frequency: 1976, gain: 0.16, decay: 11 })
  return samples
}

/** The car coming down. */
function drop(): Float32Array {
  const samples = silence(0.4)
  addTone(samples, { at: 0, seconds: 0.35, frequency: 88, slideTo: 44, gain: 0.85, decay: 11 })
  addMetal(samples, { frequency: 230, gain: 0.25, decay: 20 })
  return samples
}

function leave(): Float32Array {
  const samples = silence(1.3)
  addEngine(samples, { from: 95, to: 330, seconds: 1.25, gain: 0.22, isComing: false })
  addRush(samples, { seed: 33, seconds: 0.3, gain: 0.35, dullness: 0.6, rise: 0.1 })
  return samples
}

/** A wheel going down the pit lane by itself. */
function bounce(): Float32Array {
  const samples = silence(1.1)
  for (const [index, at] of [0, 0.32, 0.55, 0.71, 0.82].entries())
    addTone(samples, { at, seconds: 0.26, frequency: 150 - index * 6, slideTo: 70, gain: 0.6 / (index + 1) ** 0.6, decay: 17 })
  return samples
}

/** One cheer, from a pit wall with about six people on it. */
function cheer(): Float32Array {
  const samples = silence(1.4)
  addRush(samples, { seed: 71, seconds: 1.35, gain: 0.55, dullness: 0.45, rise: 0.18 })
  for (const [index, frequency] of [392, 440, 523, 587, 349, 494].entries())
    addTone(samples, { at: 0.02 * index, seconds: 1, frequency: frequency * 0.9, slideTo: frequency * 1.12, gain: 0.07, decay: 2.6 })
  return samples
}

function click(index: number): Float32Array {
  const samples = silence(0.09)
  addMetal(samples, { frequency: 330 * 2 ** (index / 6), gain: 0.34, decay: 55 })
  addRush(samples, { seed: 3 + index, seconds: 0.02, gain: 0.5, dullness: 0.2, rise: 0.1 })
  return samples
}

const isClick = (sound: OneShot): sound is Click => CLICKS.includes(sound as Click)

export const samplesOf = (sound: OneShot): Float32Array => clipSamples(isClick(sound) ? click(CLICKS.indexOf(sound)) : SHAPES[sound]())
