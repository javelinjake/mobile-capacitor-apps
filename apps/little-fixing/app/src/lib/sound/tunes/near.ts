import type { Tune } from '../notes'
import { melody } from '../melody'
import { times } from '../notes'

/** Warm lamps, sea out of the window. Bars 1 to 8, unhurried, with the box answering from another room. */
export const HOME: Tune = {
  tempo: 84,
  beats: 3,
  key: 65,
  mode: 'major',
  volume: 0.51,
  lines: [
    {
      instrument: 'triangle',
      gain: 0.5,
      notes: ['- | -', melody(1, 4), melody(5, 8), times(4, '-'), '1 3 6 | 5*2 3 | 4*3 | 3*3', times(6, '-')],
    },
    {
      instrument: 'box',
      gain: 0.16,
      octave: 1,
      notes: [times(10, '-'), 'r 8 6 | 5*3 | r 6 4 | 2*3', times(4, '-'), 'r*2 5 | 3*3', times(4, '-')],
    },
    {
      instrument: 'pluck',
      gain: 0.4,
      octave: -1,
      notes: [
        '1 5 10 | 1 5 9',
        '1 5 10 | 3 5 8 | 2 6 11 | -2 2 7',
        '-3 1 6 | 1 5 10 | 2 6 11 | -2 2 7',
        '-3 1 6 | 1 5 10 | 2 6 11 | -2 2 7',
        '1 5 10 | -1 3 8 | -3 1 6 | 1 5 10',
        '1 5 9 | 1 5 10 | 1*3 | - | - | -',
      ],
    },
  ],
}

/** Shop windows, wet pavement after rain. The melody straightened out to walk to, and the last drips off the awnings. */
export const STREET: Tune = {
  tempo: 112,
  beats: 4,
  key: 67,
  mode: 'major',
  volume: 0.57,
  lines: [
    {
      instrument: 'square',
      gain: 0.34,
      notes: [
        '- | -',
        '1*1.5 3/2 6*2 | 5*3 3 | 2*1.5 4/2 8*2 | 7*3 5',
        '6*1.5 7/2 8*2 | 5*3 3 | 4 3 2*2 | 5*4',
        times(4, '-'),
        '1*1.5 3/2 6*2 | 5*1.5 3/2 5*2 | 2*1.5 4/2 8*2 | 7*1.5 5/2 7*2',
        times(8, '-'),
      ],
    },
    {
      instrument: 'pluck',
      gain: 0.36,
      octave: -1,
      notes: [
        '1 5+10 -2 r | 1 5+10 -2 r',
        '1 5+10 -2 r | 1 5+10 -2 5+10 | 2 6+11 -1 r | -2 2+7 2 r',
        '-3 4+6 1 r | 1 5+10 -2 r | 2 6+9 -1 r | -2 2+7 2 r',
        '1 5+10 -2 r | 1 5+10 -2 r | 2 6+11 -1 r | -2 2+7 2 r',
        '1 5+10 -2 r | 1 5+10 -2 5+10 | 2 6+11 -1 r | -2 2+7 2 r',
        '-3 4+6 1 r | 2 6+11 -1 r | 1 5+10 -2 r | 1*4',
        times(4, '-'),
      ],
    },
    {
      instrument: 'box',
      gain: 0.12,
      octave: 1,
      notes: [
        times(10, '-'),
        'r*1.5 8/2 r 5 | r*3 3 | r*1.5 9/2 r 6 | r*4',
        times(4, '-'),
        'r*2.5 8/2 r | r*2 6 r | r*1.5 5/2 r*2 | r*3 3',
        'r*4 | r*2 5 r | - | -',
      ],
    },
  ],
}

/** Lanterns on black water. Bars 1 to 8 rocking in six, low on a squeezebox, over the sad chord instead of the glad one. */
export const HARBOUR: Tune = {
  tempo: 140,
  beats: 6,
  key: 58,
  mode: 'major',
  volume: 0.8,
  lines: [
    {
      instrument: 'organ',
      gain: 0.36,
      notes: [
        '- | -',
        '1*2 3 6*3 | 5*5 3 | 2*2 4 8*3 | 7*5 5',
        '6*2 7 8*3 | 5*5 3 | 4*2 3 2*3 | 5*6',
        times(4, '-'),
        '1*2 3 6*3 | 5*5 3 | 4*2 3 2*3 | 3*6',
        times(4, '-'),
      ],
    },
    {
      instrument: 'pluck',
      gain: 0.36,
      octave: -1,
      notes: [
        times(2, '-1*2 3 8*2 3'),
        '-1*2 3 8*2 3 | 1*2 5 10*2 5 | 2*2 6 11*2 6 | -2*2 2 7*2 2',
        '-3*2 1 6*2 1 | 1*2 5 10*2 5 | 2*2 6 11*2 6 | -2*2 2 7*2 2',
        '-1*2 3 8*2 3 | -1*2 3 8*2 3 | -3*2 1 6*2 1 | -2*2 2 7*2 2',
        '-1*2 3 8*2 3 | 1*2 5 10*2 5 | 2*2 6 11*2 6 | 1*2 5 10*2 5',
        '-1*2 3 8*3 | -1*6 | - | -',
      ],
    },
    {
      instrument: 'box',
      gain: 0.13,
      octave: 1,
      notes: [times(10, '-'), 'r*3 8*3 | r*3 10*3 | r*3 8*3 | r*3 9*3', times(4, '-'), 'r*3 8*3 | r*3 5*3 | - | -'],
    },
  ],
}

/** Low gold sun, long bean-pole shadows. Bars 5 to 8 picked slowly over one low chord, and somebody whistling two rows away. */
export const ALLOTMENTS: Tune = {
  tempo: 76,
  beats: 3,
  key: 62,
  mode: 'major',
  volume: 0.74,
  lines: [
    {
      instrument: 'pluck',
      gain: 0.55,
      notes: [
        '- | -',
        melody(5, 8),
        '- | - | - | r 5 3',
        '6*1.5 7/2 8 | 5*2 3 | 4 3 2 | 1*3',
        times(8, '-'),
      ],
    },
    {
      instrument: 'triangle',
      gain: 0.2,
      octave: 1,
      notes: [times(6, '-'), '1 3 6 | 5*3 | r 3 2 | 1*3', times(6, '-'), '1 3 6 | 5*3', times(4, '-')],
    },
    {
      instrument: 'triangle',
      gain: 0.28,
      octave: -1,
      swells: 0.7,
      notes: [
        times(2, '1+5*3'),
        '4+8*3 | 1+5*3 | 4+6*3 | 2+5*3',
        '4+8*3 | 1+5*3 | 1+4*3 | 1+5*3',
        '4+8*3 | 1+5*3 | 4+6*3 | 1+5*3',
        '1+5*3 | - | 4+8*3 | 1+5*3 | - | - | - | -',
      ],
    },
  ],
}
