import type { Tune } from '../notes'
import { melody, pah } from '../melody'
import { times } from '../notes'

/** The band at the end of the pier, on a dry Wednesday or Sunday evening: a slow one, for two people and some chips. Bars 5 to 12, once round and a rest. */
export const BANDSTAND: Tune = {
  tempo: 84,
  beats: 3,
  key: 65,
  mode: 'major',
  volume: 0.66,
  lines: [
    { instrument: 'triangle', gain: 0.44, octave: 1, notes: [times(2, '-'), melody(9, 12), melody(5, 8), times(2, '-'), melody(1, 4), times(8, '-')] },
    {
      instrument: 'pluck',
      gain: 0.2,
      notes: [
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('4+6', '3+5', '4+6', '3+5'),
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('3+5', '3+5', '4+6', '4+7'),
        times(4, '-'),
      ],
    },
    {
      instrument: 'organ',
      gain: 0.16,
      octave: -1,
      swells: 0.6,
      notes: [
        '1*3 | 5*3',
        '1*3 | 3*3 | 4*3 | 5*3',
        '4*3 | 3*3 | 2*3 | 1*3',
        '1*3 | 5*3',
        '1*3 | 3*3 | 2*3 | 5*3',
        times(8, '-'),
      ],
    },
  ],
}
