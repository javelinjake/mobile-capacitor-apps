import type { VillageSound } from './types'
import { melody, pah } from '../melody'
import { times } from '../notes'

/**
 * Somebody humming in a cable car: the first four bars, which are the bit that Morwenna knows. A box has them next, an
 * octave up and from the other end of the village. Then there is a stop, half way, for the view.
 */
const tune = {
  tempo: 104,
  beats: 3,
  key: 68,
  mode: 'major',
  volume: 0.58,
  lines: [
    {
      instrument: 'triangle',
      gain: 0.36,
      notes: ['- | -', melody(1, 4), times(6, '-'), melody(1, 4), '1 3 6 | 5*3', times(4, '-'), melody(9, 10), '6*2 5 | 5*3', times(4, '-')],
    },
    {
      instrument: 'box',
      gain: 0.2,
      octave: 1,
      notes: [times(6, '-'), '- | -', melody(1, 4), times(4, '-'), 'r*2 8 | 5*3', '- | -', 'r 8 6 | 5*3', times(4, '-'), 'r 6 5 | 3*3 | - | -'],
    },
    {
      // First on the one side, and then on the other.
      instrument: 'pluck',
      gain: 0.26,
      octave: -1,
      notes: [
        '1 r r | 8 r r',
        '1 r r | 8 r r | 2 r r | 9 r r',
        '1 r r | 8 r r',
        '1 r r | 8 r r | 2 r r | 9 r r',
        '4 r r | 8 r r | 2 r r | 9 r r',
        '1 r r | 8 r r | 5 r r | - ',
        '- | -',
        '1 r r | 8 r r | 4 r r | 8 r r',
        '1 r r | 8 r r | - | -',
      ],
    },
    {
      instrument: 'square',
      gain: 0.07,
      octave: -1,
      notes: [
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('4+6', '3+5', '4+6', '4+7'),
        pah('3+5', '3+5', '4+7', '4+7'),
        '- | -',
        pah('3+5', '3+5', '4+6', '3+5'),
        pah('3+5', '3+5'),
        '- | -',
      ],
    },
  ],
} satisfies VillageSound['tune']

/** Great Wobbling: a good deal of wind, and boards that have something to say about it. */
export const greatWobbling: VillageSound<'Morwenna' | 'Stan' | 'Dot', 'great-wobbling' | 'spirit-level' | 'top-station'> = {
  voices: {
    // The note that the tune is in. It is a hum with words on.
    Morwenna: { key: 68, pace: 0.15, lilt: 4.2, size: 1.04 },
    // One at each end, with everybody else in the middle.
    Stan: { key: 40, pace: 0.145, lilt: 2.2, size: 0.93 },
    Dot: { key: 67, pace: 0.145, lilt: 2.2, size: 1.06 },
  },
  tune,
  place: { loops: { wind: 0.42, planks: 0.4 } },
  rooms: {
    'spirit-level': { loops: { kettle: 0.6, room: 0.5, planks: 0.2 } },
    'top-station': { loops: { wind: 0.7 } },
  },
  roofs: { 'spirit-level': 'tiles' },
}
