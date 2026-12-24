import { addTone } from '@ld/game'

/**
 * The pub piano on the home screen: the Bridal Chorus (Wagner, 1850, long out of copyright), played by somebody who
 * has had a sherry. Eight bars that loop.
 */
const BEAT = 0.46
const BARS = 8
const BEATS_IN_A_BAR = 4

const NOTES = { C3: 130.8, D3: 146.8, F2: 87.3, G2: 98, C2: 65.4, E3: 164.8, F3: 174.6, G3: 196, A3: 220, B3: 246.9, G4: 392, A4: 440, B4: 493.9, C5: 523.3, D5: 587.3, E5: 659.3, F5: 698.5, G5: 784 } as const
type Note = keyof typeof NOTES

/** The tune: each bar's notes as [beat in the bar, note]. */
const TUNE: ReadonlyArray<ReadonlyArray<readonly [number, Note]>> = [
  [[0, 'G4'], [1, 'C5'], [1.7, 'C5'], [2, 'C5']],
  [[0, 'G4'], [1, 'D5'], [1.7, 'B4'], [2, 'C5']],
  [[0, 'G4'], [1, 'C5'], [1.7, 'F5'], [2, 'F5'], [3, 'E5'], [3.7, 'D5']],
  [[0, 'C5'], [1, 'B4'], [1.7, 'C5'], [2, 'D5']],
  [[0, 'G4'], [1, 'C5'], [1.7, 'C5'], [2, 'C5']],
  [[0, 'G4'], [1, 'D5'], [1.7, 'B4'], [2, 'C5']],
  [[0, 'G4'], [1, 'C5'], [1.7, 'E5'], [2, 'G5'], [3, 'E5'], [3.7, 'C5']],
  [[0, 'A4'], [1, 'D5'], [1.7, 'E5'], [2, 'C5']],
]

/** The left hand: a low note, then a chord, twice a bar. */
const LEFT_HAND: ReadonlyArray<{ low: Note, chord: readonly Note[] }> = [
  { low: 'C2', chord: ['E3', 'G3'] },
  { low: 'G2', chord: ['F3', 'B3'] },
  { low: 'F2', chord: ['F3', 'A3'] },
  { low: 'G2', chord: ['D3', 'B3'] },
  { low: 'C2', chord: ['E3', 'G3'] },
  { low: 'G2', chord: ['F3', 'B3'] },
  { low: 'C2', chord: ['E3', 'G3'] },
  { low: 'G2', chord: ['F3', 'B3'] },
]

/** One struck string: a few harmonics, and a second string slightly out of tune, because it is that sort of pub. */
function strike(samples: Float32Array, at: number, note: Note, gain: number) {
  const frequency = NOTES[note]
  addTone(samples, { at, seconds: 1.2, frequency, gain, decay: 3.4 })
  addTone(samples, { at, seconds: 1.2, frequency: frequency * 1.004, gain: gain * 0.7, decay: 3.8 })
  addTone(samples, { at, seconds: 0.7, frequency: frequency * 2, gain: gain * 0.4, decay: 6 })
  addTone(samples, { at, seconds: 0.4, frequency: frequency * 3, gain: gain * 0.2, decay: 9 })
}

export const PIANO_SECONDS = BARS * BEATS_IN_A_BAR * BEAT

/** Plays one bar into its place. They are drawn one at a time, so a slow phone is never busy for long. */
export function drawBar(samples: Float32Array, bar: number) {
  const start = bar * BEATS_IN_A_BAR * BEAT
  for (const [beat, note] of TUNE[bar]!)
    strike(samples, start + beat * BEAT, note, 0.2)

  const { low, chord } = LEFT_HAND[bar]!
  for (const beat of [0, 2])
    strike(samples, start + beat * BEAT, low, 0.2)
  for (const beat of [1, 3]) {
    for (const note of chord)
      strike(samples, start + beat * BEAT, note, 0.08)
  }
}

export async function drawPiano(samples: Float32Array) {
  for (let bar = 0; bar < BARS; bar++) {
    drawBar(samples, bar)
    await new Promise(resolve => setTimeout(resolve, 0))
  }
}
