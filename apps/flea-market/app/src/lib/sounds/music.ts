import { addNoise, addTone, clipSamples, SYNTH_SAMPLE_RATE, synthNoise } from '@ld/game'

/**
 * The hall’s own tune: a slow waltz on something like an old piano. It starts as a few notes in an empty room, and every
 * few jobs somebody else joins in. Each part goes round in the same number of seconds, so they stay together.
 */
const BEAT = 0.5
const BARS = 8
export const TUNE_SECONDS = BEAT * 3 * BARS

const NOTE = (steps: number) => 220 * 2 ** (steps / 12)
/** A minor to F to C to G, twice, the second time ending somewhere warmer. In semitones from A. */
const CHORDS = [[0, 3, 7], [-4, 0, 3], [3, 7, 10], [-2, 2, 5], [0, 3, 7], [-4, 0, 3], [-2, 2, 5], [3, 7, 10]] as const
/** Bar, beat and pitch. */
const MELODY = [
  [0, 0, 12],
  [0, 2, 10],
  [1, 0, 8],
  [1, 2, 7],
  [2, 0, 10],
  [2, 1, 12],
  [2, 2, 15],
  [3, 0, 14],
  [4, 0, 12],
  [4, 1, 15],
  [4, 2, 19],
  [5, 0, 20],
  [5, 2, 15],
  [6, 0, 14],
  [6, 1, 17],
  [6, 2, 14],
  [7, 0, 15],
] as const

export type Part = 'melody' | 'bass' | 'chords' | 'bells' | 'chatter'
/** Who is playing by how many jobs. */
export const JOINS_AT: Record<Part, number> = { melody: 0, bass: 2, chords: 4, chatter: 5, bells: 8 }
export const PARTS = Object.keys(JOINS_AT) as Part[]

/** How fast a note has to fade to be gone by its end. One that is cut off clicks. */
const GONE = 5

function pluck(samples: Float32Array, at: number, frequency: number, gain: number, seconds = 1.4) {
  for (const [times, share, decay] of [[1, 1, 3.2], [2, 0.42, 4.6], [3, 0.16, 6.5], [4.02, 0.07, 9]] as const)
    addTone(samples, { at, seconds, frequency: frequency * times, gain: gain * share, decay: Math.max(decay, GONE / seconds) })
}

/** A murmur of people, for the back of the hall. */
function chatter(samples: Float32Array) {
  const noise = synthNoise(17)
  for (let at = 0; at < TUNE_SECONDS - 0.4; at += 0.11 + (noise() + 1) * 0.09)
    addNoise(samples, { at, seconds: 0.16 + (noise() + 1) * 0.1, gain: 0.35 + noise() * 0.2, muffle: 0.8 + noise() * 0.06, seed: Math.floor((noise() + 1) * 9999) })
}

export function partOf(part: Part): Float32Array {
  const samples = new Float32Array(Math.floor(TUNE_SECONDS * SYNTH_SAMPLE_RATE))
  const startOf = (bar: number, beat = 0) => (bar * 3 + beat) * BEAT
  switch (part) {
    case 'melody':
      MELODY.forEach(([bar, beat, pitch]) => pluck(samples, startOf(bar, beat), NOTE(pitch + 12), 0.16))
      break
    case 'bells':
      MELODY.forEach(([bar, beat, pitch]) => addTone(samples, { at: startOf(bar, beat), seconds: 1, frequency: NOTE(pitch + 24), gain: 0.06, decay: GONE }))
      break
    case 'bass':
      CHORDS.forEach(([root], bar) => pluck(samples, startOf(bar), NOTE(root - 12), 0.26))
      break
    case 'chords':
      CHORDS.forEach((chord, bar) => [1, 2].forEach(beat => chord.forEach(pitch => pluck(samples, startOf(bar, beat), NOTE(pitch), 0.07, 0.6))))
      break
    case 'chatter':
      chatter(samples)
      break
  }
  return clipSamples(samples)
}
