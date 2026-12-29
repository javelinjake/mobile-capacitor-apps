import type { SynthSound } from '@ld/game'
import { addTone, SYNTH_SAMPLE_RATE } from '@ld/game'
import { addSquelch } from './sounds'

/**
 * What comes off the stage: a loop for each size of band, from one man and a drum machine up to the full works, and rain for
 * when nobody is on. Each is a whole number of bars, and every note is wrapped round the end, so it joins up with itself.
 */
interface Tune {
  tempo: number
  /** Four bars, a root note each, as steps above a low A. */
  roots: [number, number, number, number]
  minor: boolean
  /** Which quavers of a bar each thing plays on. */
  kick: readonly number[]
  snare: readonly number[]
  bass: readonly number[]
  hats: boolean
  /** Sixteen notes a bar's worth of tune, in steps of the scale, or null for a rest. */
  lead: readonly (number | null)[]
  chords: boolean
}

const MAJOR = [0, 2, 4, 5, 7, 9, 11]
const MINOR = [0, 2, 3, 5, 7, 8, 10]

const TUNES = {
  band1: { tempo: 96, roots: [3, 3, 8, 10], minor: false, kick: [0, 4], snare: [], bass: [0, 4], hats: false, lead: [0, null, 2, null, 4, null, 2, null, 5, null, 4, null, 2, null, 1, null], chords: false },
  band2: { tempo: 112, roots: [0, 5, 0, 7], minor: false, kick: [0, 4], snare: [2, 6], bass: [0, 2, 4, 6], hats: false, lead: [4, null, 4, 2, 0, null, 2, null, 4, null, 5, 4, 2, null, null, null], chords: true },
  band3: { tempo: 122, roots: [0, 8, 3, 10], minor: true, kick: [0, 2, 4, 6], snare: [2, 6], bass: [1, 3, 5, 7], hats: true, lead: [0, null, 0, 2, null, 4, null, 2, 0, null, 0, 2, null, 6, 4, null], chords: true },
  band4: { tempo: 134, roots: [0, 3, 5, 10], minor: true, kick: [0, 3, 4], snare: [2, 6], bass: [0, 1, 2, 3, 4, 5, 6, 7], hats: true, lead: [7, null, 6, 4, null, 4, 2, null, 4, null, 2, 0, null, 0, 2, 4], chords: true },
  band5: { tempo: 128, roots: [0, 7, 9, 5], minor: false, kick: [0, 2, 4, 6], snare: [2, 6], bass: [0, 1, 3, 4, 5, 7], hats: true, lead: [4, null, 4, 5, 7, null, 5, 4, 2, null, 4, null, 7, 9, 7, null], chords: true },
} as const satisfies Record<string, Tune>

export type MusicName = keyof typeof TUNES | 'rain'

/** One tone with a bit of an edge to it, wrapped round the end of the loop. */
function note(samples: Float32Array, at: number, seconds: number, frequency: number, gain: number, decay: number, edge = 0.3) {
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  const count = Math.floor(seconds * SYNTH_SAMPLE_RATE)
  for (let i = 0; i < count; i++) {
    const t = i / SYNTH_SAMPLE_RATE
    const turn = Math.PI * 2 * frequency * t
    const shape = Math.sin(turn) + edge * Math.sin(turn * 2) + edge * 0.6 * Math.sin(turn * 3)
    samples[(from + i) % samples.length]! += shape * gain * Math.exp(-t * decay) * Math.min(1, i / 80) * Math.min(1, (count - i) / 200)
  }
}

function drum(samples: Float32Array, at: number, kind: 'kick' | 'snare' | 'hat') {
  const hit = new Float32Array(Math.floor(0.2 * SYNTH_SAMPLE_RATE))
  if (kind === 'kick') {
    addTone(hit, { at: 0, seconds: 0.18, frequency: 128, slideTo: 44, gain: 0.62, decay: 15 })
  }
  else if (kind === 'snare') {
    addSquelch(hit, { seconds: 0.15, from: 0.95, to: 0.6, gain: 0.42, decay: 22, seed: 5 })
    addTone(hit, { at: 0, seconds: 0.09, frequency: 210, slideTo: 160, gain: 0.26, decay: 30 })
  }
  else {
    addSquelch(hit, { seconds: 0.05, from: 1, to: 1, gain: 0.12, decay: 70, seed: 6 })
  }
  const from = Math.floor(at * SYNTH_SAMPLE_RATE)
  for (let i = 0; i < hit.length; i++)
    samples[(from + i) % samples.length]! += hit[i]!
}

const pitch = (steps: number) => 55 * 2 ** (steps / 12)

function play({ tempo, roots, minor, kick, snare, bass, hats, lead, chords }: Tune): SynthSound {
  const quaver = 60 / tempo / 2
  const bar = quaver * 8
  const scale = minor ? MINOR : MAJOR
  const inScale = (step: number) => scale[step % 7]! + 12 * Math.floor(step / 7)
  return {
    seconds: bar * 4,
    draw: (samples) => {
      roots.forEach((root, b) => {
        const start = b * bar
        kick.forEach(q => drum(samples, start + q * quaver, 'kick'))
        snare.forEach(q => drum(samples, start + q * quaver, 'snare'))
        if (hats)
          Array.from({ length: 8 }, (_, q) => drum(samples, start + q * quaver, 'hat'))
        bass.forEach(q => note(samples, start + q * quaver, quaver * 0.92, pitch(root), 0.3, 5, 0.5))
        // The tune stays in the first chord's key; only what is under it moves.
        lead.forEach((step, i) => {
          if (step !== null)
            note(samples, start + i * quaver / 2, quaver * 0.9, pitch(36 + inScale(step) + (b === 3 && i > 11 ? 12 : 0)), 0.11, 6)
        })
        if (chords) {
          for (const q of [1, 3, 5, 7]) {
            for (const step of [0, minor ? 3 : 4, 7])
              note(samples, start + q * quaver, quaver * 0.6, pitch(24 + root + step), 0.055, 9)
          }
        }
      })
    },
  }
}

/** Rain on canvas, four seconds of it, faded over its own join. */
const rain: SynthSound = {
  seconds: 4,
  draw: (samples) => {
    const over = Math.floor(0.5 * SYNTH_SAMPLE_RATE)
    const long = new Float32Array(samples.length + over)
    addSquelch(long, { seconds: 4.5, from: 0.34, to: 0.34, gain: 0.3, decay: 0, seed: 21 })
    for (let i = 0; i < 90; i++)
      addTone(long, { at: (i * 0.6180339 * 4.4) % 4.4, seconds: 0.03, frequency: 700 + (i * 389) % 1700, gain: 0.05, decay: 90 })
    for (let i = 0; i < samples.length; i++)
      samples[i] = i < over ? long[i]! * i / over + long[samples.length + i]! * (1 - i / over) : long[i]!
  },
}

export const MUSIC: Readonly<Record<MusicName, SynthSound>> = {
  ...Object.fromEntries(Object.entries(TUNES).map(([name, tune]) => [name, play(tune)])) as Record<keyof typeof TUNES, SynthSound>,
  rain,
}
