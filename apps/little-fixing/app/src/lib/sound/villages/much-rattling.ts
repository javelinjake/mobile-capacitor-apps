import type { VillageSound } from './types'
import { melody, pah } from '../melody'
import { times } from '../notes'

/**
 * Somebody humming, and a clock keeping time under them: bars 9 to 12 on a plucked string and a box, with the tick on
 * every beat. Then a few bars with only the clock in, for listening to.
 */
const tune = {
  tempo: 96,
  beats: 3,
  key: 66,
  mode: 'major',
  volume: 0.56,
  lines: [
    {
      instrument: 'pluck',
      gain: 0.5,
      notes: ['- | -', melody(9, 12), '- | -', '1*1.5 3/2 6 | 5*2 3 | 4 6 10 | 9*3', '- | -', melody(5, 8), times(8, '-')],
    },
    {
      instrument: 'box',
      gain: 0.15,
      octave: 1,
      notes: [times(6, '-'), 'r 8 6 | 5*3', times(4, '-'), 'r 9 8 | 5*3', times(4, '-'), 'r*2 8 | 5*3', times(6, '-')],
    },
    {
      instrument: 'square',
      gain: 0.09,
      notes: [
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        '- | -',
        pah('3+5', '3+5', '4+6', '4+7'),
        '- | -',
        pah('4+6', '3+5', '4+6', '3+5'),
        times(8, '-'),
      ],
    },
    {
      instrument: 'triangle',
      gain: 0.3,
      octave: -1,
      notes: [
        '1 r r | 5 r r',
        '1 r r | 3 r r | 4 r r | 2 r r',
        '5 r r | 1 r r',
        '1 r r | 3 r r | 4 r r | 2 r r',
        '5 r r | 1 r r',
        '4 r r | 3 r r | 2 r r | 1 r r',
        '1 r r | 5 r r | 1 r r | 5 r r | 1 r r | 5 r r | - | -',
      ],
    },
  ],
} satisfies VillageSound['tune']

/** Much Rattling: a brook, a clock, three kettles, and whatever is loose. The trains are in `../small`. */
export const muchRattling: VillageSound<'Hilda' | 'Cyril' | 'Bea', 'much-rattling' | 'tea-room' | 'clock-tower'> = {
  voices: {
    // Set for trains.
    Hilda: { key: 62, pace: 0.125, lilt: 4.4, size: 1.12 },
    // Quiet, and in no hurry. He has eighty-eight turns to do.
    Cyril: { key: 42, pace: 0.175, lilt: 1.6, size: 0.94 },
    // Nine, and a little lower than Wren: she has been shouting over trains.
    Bea: { key: 65, pace: 0.098, lilt: 3.9, size: 1.28 },
  },
  tune,
  place: { loops: { brook: 0.55, wind: 0.1 } },
  rooms: {
    'tea-room': { loops: { kettle: 0.8, room: 0.5 } },
    'clock-tower': { loops: { clockwork: 0.7, wind: 0.18, room: 0.3 } },
  },
  // Lead, on the tower. It drums like slates, only further up.
  roofs: { 'tea-room': 'tiles', 'clock-tower': 'slates' },
}
