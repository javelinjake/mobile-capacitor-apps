import type { Tune } from './notes'

/**
 * The fair organ's melody, which every tune in the village is made from: sixteen bars of a slow waltz. It climbs a step
 * too far and leans back, twice, and the last four bars are the only ones that ever come home.
 *
 * Nobody hears those last four until the lighthouse turns. The nine places, the music box and the organ all stop short.
 */
export const MELODY = [
  '1 3 6',
  '5*2 3',
  '2 4 8',
  '7*2 5',

  '6*1.5 7/2 8',
  '5*2 3',
  '4 3 2',
  '5*3',

  '1 3 6',
  '5*2 3',
  '4 6 10',
  '9*2 8',

  '6*1.5 7/2 8',
  '5*2 3',
  '2 4 7',
  '8*3',
] as const

/** Some bars of it, counted from 1. */
export function melody(from: number, to: number): string {
  return MELODY.slice(from - 1, to).join(' | ')
}

/** The "pah pah" of a waltz: each chord short, on the second and third beats of its own bar. */
export function pah(...chords: string[]): string {
  return chords.map(chord => `r ${chord}/2 r/2 ${chord}/2 r/2`).join(' | ')
}

/** Mrs Lall's box, wound once a year. She says it knows the whole tune. It winds down a little way into the second half. */
export const MUSIC_BOX: Tune = {
  tempo: 100,
  beats: 3,
  key: 67,
  mode: 'major',
  volume: 0.55,
  slows: { from: 7, to: 2.1 },
  lines: [
    { instrument: 'box', gain: 0.6, octave: 1, notes: [melody(1, 10)] },
    {
      instrument: 'box',
      gain: 0.24,
      notes: [
        '1 5 8 | 3 5 8 | 2 6 8 | 2 5 7',
        '4 6 8 | 3 5 8 | 2 4 6 | 2 4 5',
        '1 5 8 | 1*3',
      ],
    },
  ],
}

/** Olwen's fair organ, mended. It plays twelve bars, hangs on, and runs out of wind. */
export const FAIR_ORGAN: Tune = {
  tempo: 126,
  beats: 3,
  key: 60,
  mode: 'major',
  volume: 0.81,
  lines: [
    { instrument: 'organ', gain: 0.4, octave: 1, notes: ['- | -', melody(1, 12), '5*3 | -'] },
    {
      instrument: 'organ',
      gain: 0.13,
      notes: [
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('4+6', '3+5', '4+6', '4+7'),
        pah('3+5', '3+6', '4+6', '4+6'),
        '4+7*3 | -',
      ],
    },
    {
      instrument: 'organ',
      gain: 0.22,
      octave: -1,
      notes: [
        '1 r r | 5 r r',
        '1 r r | 3 r r | 2 r r | 5 r r',
        '4 r r | 3 r r | 2 r r | 5 r r',
        '1 r r | 6 r r | 4 r r | 2 r r',
        '5*3 | -',
      ],
    },
  ],
}

/** The keys with no teeth, as piano keys: the two notes the melody leans on, and four of the ones under it. */
export const MISSING_KEYS: readonly number[] = [81, 84, 53, 55, 64, 71]
