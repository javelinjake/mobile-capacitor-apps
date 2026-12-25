import type { Tune } from './notes'
import { melody, pah } from './melody'
import { secondsOf, times } from './notes'

/**
 * The lighthouse turns, and the whole melody is heard for the first time: once on the music box, with the village joining
 * in a line at a time, and once on everything the village has. In the key of your own bedroom, because it goes home.
 *
 * Four bars of the lamp coming up, sixteen, sixteen, and four to stop.
 */
export const ENDING: Tune = {
  tempo: 112,
  beats: 3,
  key: 65,
  mode: 'major',
  volume: 0.44,
  slows: { from: 35, to: 1.9 },
  lines: [
    // The melody: a box on its own, then the organ over it.
    {
      instrument: 'box',
      gain: 0.42,
      octave: 1,
      notes: [
        '- | r*2 5 | - | r 5 3',
        melody(1, 16),
        '8*3 | 12/2 10/2 8*2 | 9*3 | r 9/2 11/2 9',
        '6*3 | r 10/2 12/2 10 | 9*3 | r 9/2 11/2 12',
        '8*3 | r 10/2 12/2 10 | 8*3 | r 9/2 8/2 4',
        '6*3 | r 10/2 8/2 5 | 9*3 | 8/2 10/2 12/2 10/2 8',
        '1 3 6 | 5*3 | 8/2 10/2 12*2 | -',
      ],
    },
    {
      instrument: 'organ',
      gain: 0.3,
      octave: 1,
      notes: [times(20, '-'), melody(1, 16), '- | - | 1+3+5*3 | -'],
    },
    // A flute underneath it, an octave down, from the fifth bar.
    {
      instrument: 'triangle',
      gain: 0.26,
      notes: [times(8, '-'), melody(5, 16), melody(1, 16), '1 3 6 | 5*3 | 8*3 | -'],
    },
    // The tune that goes against it, the second time round. Its half step down, twelve bars in, is the one sad note.
    {
      instrument: 'square',
      gain: 0.2,
      notes: [
        times(12, '-'),
        '3*3 | 3*2 5 | 6*3 | 6 5 4',
        '4*3 | 3*3 | 4*3 | 3*3',
        '5*3 | 3*2 5 | 6*3 | 4*2 2',
        '1*2 2 | 3 2 1 | 2*3 | 2*2 4',
        '3*3 | 5*3 | 6*3 | 6b*3',
        '6*3 | 5*3 | 4*3 | 3*3',
        '1*3 | 3*3 | 3*3 | -',
      ],
    },
    // Two notes of each chord: held while the lamp comes up, then the "pah pah".
    {
      instrument: 'organ',
      gain: 0.14,
      swells: 0.5,
      notes: ['1+5*3 | - | 1+5*3 | -', times(28, '-'), times(8, '-')],
    },
    {
      instrument: 'organ',
      gain: 0.1,
      notes: [
        times(12, '-'),
        pah('3+5', '3+6', '4+6', '4+6', '4+6', '3+5', '2+4', '3+5'),
        pah('3+5', '3+5', '4+6', '2+4', '4+6', '3+5', '2+6', '2+4'),
        pah('3+5', '3+6', '4+6', '4+6b', '3+6', '3+5', '2+4', '3+5'),
        '1+6*3 | 3+5*3 | 3+5*3 | -',
      ],
    },
    {
      instrument: 'pluck',
      gain: 0.42,
      octave: -1,
      notes: [
        times(4, '-'),
        '1 5 10 | 3 5 8 | 2 6 11 | -2 2 7',
        '-3 1 6 | 1 5 10 | 2 6 11 | -2 2 7',
        '1*3 | -1*3 | -3*3 | 2*3 | -3*3 | -2*3 | -2*3 | 1 -2 1',
        '1*3 | -4*3 | 2*3 | -2*3 | -3*3 | -4*3 | 2*3 | -2*3',
        '1*3 | -1*3 | -3*3 | -3*3 | -1*3 | -2*3 | -2*3 | 1 -2 1',
        '-3*3 | 1*3 | 1+5+10*3 | -',
      ],
    },
  ],
}

/** How long it lasts, for the scene to be timed to. */
export const ENDING_SECONDS = secondsOf(ENDING)
