import type { Call } from './voices'
import { REGULAR_IDS } from '@ld/any-other-business-core'
import { addNoise, addTone } from '@ld/game'
import { VOICES } from './voices'

/**
 * How each sound is made. There are no audio files: every one is drawn into memory the first time it is needed. Each
 * function fills an array of samples, so they can be read, and tested, without a speaker.
 */
export interface Sound { seconds: number, draw: (samples: Float32Array) => void }

/** A sheet of paper across a table. */
const slide: Sound = {
  seconds: 0.26,
  draw: (samples) => {
    addNoise(samples, { at: 0, seconds: 0.24, gain: 0.9, muffle: 0.55, seed: 3 })
    addNoise(samples, { at: 0.05, seconds: 0.1, gain: 0.5, muffle: 0.2, seed: 4 })
  },
}

/** One heavy rubber stamp: the thump, then the table. */
const stamp: Sound = {
  seconds: 0.4,
  draw: (samples) => {
    addTone(samples, { at: 0, seconds: 0.22, frequency: 120, slideTo: 58, gain: 0.85, decay: 20 })
    addNoise(samples, { at: 0, seconds: 0.07, gain: 2.4, muffle: 0.86, seed: 7 })
    addTone(samples, { at: 0.03, seconds: 0.3, frequency: 210, slideTo: 190, gain: 0.16, decay: 16 })
  },
}

/** The Echo, on the doormat: the letterbox, then the thud. */
const doormat: Sound = {
  seconds: 0.6,
  draw: (samples) => {
    addTone(samples, { at: 0, seconds: 0.1, frequency: 1450, slideTo: 1200, gain: 0.12, decay: 34 })
    addNoise(samples, { at: 0, seconds: 0.12, gain: 0.8, muffle: 0.4, seed: 11 })
    addNoise(samples, { at: 0.22, seconds: 0.16, gain: 3, muffle: 0.93, seed: 12 })
    addTone(samples, { at: 0.22, seconds: 0.18, frequency: 84, slideTo: 60, gain: 0.6, decay: 18 })
  },
}

function addCall(samples: Float32Array, { at, seconds, from, to, gain, rasp = 0, breath = 0 }: Call, index: number) {
  addTone(samples, { at, seconds, frequency: from, slideTo: to, gain, decay: 2 / seconds })
  if (rasp > 0) {
    addTone(samples, { at, seconds, frequency: from * 2.02, slideTo: to * 2.02, gain: gain * rasp * 0.7, decay: 2.5 / seconds })
    addTone(samples, { at, seconds, frequency: from * 3.05, slideTo: to * 3.05, gain: gain * rasp * 0.5, decay: 3 / seconds })
  }
  if (breath > 0)
    addNoise(samples, { at, seconds, gain: gain * breath * 3, muffle: 0.7, seed: 40 + index })
}

function voiceOf(calls: readonly Call[]): Sound {
  return {
    // A little room at the end, so the last call isn’t cut off.
    seconds: Math.max(...calls.map(call => call.at + call.seconds)) + 0.05,
    draw: samples => calls.forEach((call, index) => addCall(samples, call, index)),
  }
}

/** A village hall with nobody saying anything: air, and a strip light. It loops, so it ends where it began. */
export const ROOM: Sound = {
  seconds: 6,
  draw: (samples) => {
    // Overlapping breaths of noise, each fading in and out, keep the level steady across the join.
    for (let at = 0; at < 6; at += 0.5)
      addNoise(samples, { at, seconds: 1.4, gain: 0.5, muffle: 0.97, seed: 60 + at * 2 })
    addTone(samples, { at: 0, seconds: 6, frequency: 100, gain: 0.02, decay: 0 })
  },
}

const voices = Object.fromEntries(REGULAR_IDS.map(id => [id, voiceOf(VOICES[id])])) as Record<keyof typeof VOICES, Sound>

export const SOUNDS = { slide, stamp, doormat, ...voices }
export type SoundName = keyof typeof SOUNDS
