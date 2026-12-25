import type { Tune } from '../notes'
import { melody, pah } from '../melody'
import { times } from '../notes'

/** Dusty shafts through a glass roof. Bars 1 to 8 a line at a time, each coming back off the far wall. */
export const STATION: Tune = {
  tempo: 66,
  beats: 4,
  key: 63,
  mode: 'major',
  volume: 0.62,
  lines: [
    {
      instrument: 'triangle',
      gain: 0.46,
      notes: ['1 3 6*2 | 5*3 3 | - | - | 2 4 8*2 | 7*3 5 | - | - | 6*1.5 7/2 8*2 | 5*3 3 | - | 4 3 2*2 | 5*4 | - | - | -'],
    },
    {
      instrument: 'triangle',
      gain: 0.13,
      notes: ['r*2 1 3 | 6*2 5*2 | r 3*2 r | - | r*2 2 4 | r*2 7*2 | r 5*2 r | - | r*2 6*2 | 8*2 5*2 | r 3*2 r | r*2 4 3 | 2*2 5*2 | - | - | -'],
    },
    {
      instrument: 'organ',
      gain: 0.17,
      octave: -1,
      swells: 1.1,
      notes: ['1+5*4 | 1+5*4 | -1+3*4 | - | 2+6*4 | -2+2*4 | -2+2*4 | - | -3+1*4 | 1+5*4 | - | 2+6*4 | -2+2*4 | - | - | -'],
    },
  ],
}

/** Coloured bulbs, and the sea moving under the planks. The nearest thing to the organ itself, in a hurry. */
export const PIER: Tune = {
  tempo: 138,
  beats: 3,
  key: 60,
  mode: 'major',
  volume: 0.74,
  lines: [
    {
      instrument: 'organ',
      gain: 0.3,
      octave: 1,
      notes: ['- | - | - | -', melody(1, 8), times(8, '-'), melody(1, 2), '4 6 10 | 9*3', melody(5, 8), times(14, '-')],
    },
    {
      instrument: 'square',
      gain: 0.11,
      notes: [
        pah('3+5', '3+5', '3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7', '4+6', '3+5', '4+6', '4+7'),
        pah('3+5', '3+5', '4+6', '4+7', '3+5', '3+5', '4+7', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7', '4+6', '3+5', '4+6', '4+7'),
        pah('3+5', '3+5', '4+6', '4+7', '3+5', '3+5'),
        times(8, '-'),
      ],
    },
    {
      instrument: 'pluck',
      gain: 0.4,
      octave: -1,
      notes: [
        '1*3 | 5*3 | 1*3 | 5*3',
        '1*3 | 3*3 | 2*3 | 5*3 | 4*3 | 3*3 | 2*3 | 5*3',
        '1*3 | 5*3 | 2*3 | 5*3 | 1*3 | 5*3 | 5*3 | 1*3',
        '1*3 | 3*3 | 2*3 | 5*3 | 4*3 | 3*3 | 2*3 | 5*3',
        '1*3 | 5*3 | 2*3 | 5*3 | 1*3 | 1*3',
        times(8, '-'),
      ],
    },
    {
      instrument: 'box',
      gain: 0.13,
      octave: 1,
      notes: [
        times(12, '-'),
        '8/2 10/2 12 10 | 12*3 | 9/2 11/2 13 11 | 12*3 | 8/2 10/2 12 10 | 8*3 | 7/2 9/2 11 9 | 8*3',
        times(8, '-'),
        '8/2 10/2 12 10 | 12*3 | 9/2 11/2 13 11 | 12*3 | 10*3 | 8*3',
        times(8, '-'),
      ],
    },
  ],
}

/** Dark, then lit bay by bay. The melody turned sad over a slow belt, until the last bars find the light switch. */
export const WORKS: Tune = {
  tempo: 88,
  beats: 4,
  key: 64,
  mode: 'minor',
  volume: 0.61,
  lines: [
    {
      instrument: 'triangle',
      gain: 0.46,
      notes: [times(4, '-'), '1 3 6*2 | 5*3 3 | - | - | 4 3 2*2 | 5*4 | - | - | 3 5 8*2 | 7*4 | 6*2 5*2 | 5*4', times(6, '-')],
    },
    {
      instrument: 'square',
      gain: 0.34,
      octave: -1,
      notes: [times(18, '1 r 5/2 1/2 r'), times(4, '-')],
    },
    {
      instrument: 'pluck',
      gain: 0.2,
      notes: ['- | - | - | r*2 5+8 r | - | - | r*2 5+8 r | r*2 5+10 r | - | - | r*2 5+8 r | r*2 5+10 r | - | - | - | - | r*2 5+10 r | r*2 5+8 r | - | - | - | -'],
    },
    {
      instrument: 'organ',
      gain: 0.15,
      octave: -1,
      swells: 0.9,
      notes: [times(8, '-'), '-3+1*4 | 1+5*4 | - | - | 3+5*4 | 3+7*4 | -1+3*4 | 1+5*4', times(6, '-')],
    },
  ],
}

/** Brighter at night, under a full sky. The top of the melody, bars 9 to 12, in the one scale that floats. */
export const OBSERVATORY: Tune = {
  tempo: 60,
  beats: 3,
  key: 69,
  mode: 'lydian',
  volume: 0.54,
  lines: [
    {
      instrument: 'box',
      gain: 0.5,
      notes: ['- | 1 3 6 | 5*2 3 | - | 4 6 10 | 9*2 8 | - | - | 1 3 6 | 5*3 | - | 4 6 10 | 9*3 | - | 5*3 | - | - | - | -'],
    },
    {
      instrument: 'box',
      gain: 0.13,
      octave: 1,
      notes: ['- | - | - | r*2 5 | - | - | r 9*2 | r*2.5 6/2 | - | r*2 8 | r 5*2 | - | - | r*1.5 6*1.5 | r*2 9 | - | - | - | -'],
    },
    {
      instrument: 'triangle',
      gain: 0.28,
      octave: -1,
      swells: 1.3,
      notes: ['1+5*3 | 1+5*3 | 1+5*3 | - | 1+6*3 | 1+6*3 | 1+5*3 | - | 1+5*3 | 1+5*3 | - | 1+6*3 | 1+6*3 | - | 1+5*3 | 1+5*3 | - | - | -'],
    },
  ],
}

/** Black, until the last part. Two bars of the melody, a long way down, and a lamp that nearly comes round. */
export const LIGHTHOUSE: Tune = {
  tempo: 52,
  beats: 3,
  key: 59,
  mode: 'minor',
  volume: 0.79,
  lines: [
    {
      instrument: 'triangle',
      gain: 0.5,
      notes: ['- | 1 3 6 | 5*2 3 | - | - | - | - | 1 3 6 | 5*3 | - | - | - | - | - | - | -'],
    },
    {
      instrument: 'organ',
      gain: 0.2,
      octave: -1,
      swells: 1.5,
      notes: ['1+5*3 | - | 1+5*3 | - | -1+3*3 | - | 1+5*3 | - | 1+5*3 | - | -3+1*3 | - | 1+5*3 | - | - | -'],
    },
    {
      instrument: 'box',
      gain: 0.13,
      octave: 2,
      notes: ['- | - | - | r 5*2 | - | r 3*2 | - | - | - | r 5*2 | - | r 4*2 | - | - | - | -'],
    },
  ],
}
