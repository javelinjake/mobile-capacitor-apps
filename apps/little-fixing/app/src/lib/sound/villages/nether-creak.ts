import type { VillageSound } from './types'
import { melody, pah } from '../melody'
import { times } from '../notes'

/**
 * A waltz for eleven yards of water: bars 5 to 8 going out on a box, and the same four coming back a third lower on a
 * string. In between there is only the rowing.
 */
const tune = {
  tempo: 88,
  beats: 3,
  key: 63,
  mode: 'major',
  volume: 0.6,
  lines: [
    {
      instrument: 'box',
      gain: 0.3,
      octave: 1,
      notes: ['- | -', melody(5, 8), times(6, '-'), melody(1, 4), times(4, '-')],
    },
    {
      instrument: 'pluck',
      gain: 0.46,
      notes: ['- | -', times(4, '-'), '4*1.5 5/2 6 | 3*2 1 | 2 1 7 | 3*3', '- | -', times(4, '-'), '4 6 5 | 3*2 1 | 2*3 | -'],
    },
    {
      instrument: 'square',
      gain: 0.08,
      notes: [
        pah('3+5', '3+5'),
        pah('4+6', '3+5', '4+6', '4+7'),
        pah('4+6', '3+5', '4+6', '3+5'),
        pah('3+5', '3+5'),
        pah('3+5', '3+5', '4+6', '4+7'),
        pah('4+6', '3+5', '4+7', '4+7'),
      ],
    },
    {
      instrument: 'triangle',
      gain: 0.3,
      octave: -1,
      notes: [
        '1 r r | 5 r r',
        '4 r r | 3 r r | 2 r r | 5 r r',
        '4 r r | 3 r r | 2 r r | 1 r r',
        '1 r r | 5 r r',
        '1 r r | 3 r r | 2 r r | 5 r r',
        '4 r r | 1 r r | 5 r r | 5 r r',
      ],
    },
  ],
} satisfies VillageSound['tune']

/** Nether Creak: a pond, which keeps itself to itself, and two houses with something always just coming to the boil. */
export const netherCreak: VillageSound<'Perpetua' | 'Osk' | 'Jory', 'nether-creak' | 'mill' | 'ferry-house'> = {
  voices: {
    // Used to being heard over a wheel, and then to nobody answering.
    Perpetua: { key: 64, pace: 0.14, lilt: 2.4, size: 1.02 },
    // Low, and steady. It is a voice for calling across eleven yards.
    Osk: { key: 41, pace: 0.155, lilt: 2.8, size: 0.91 },
    // It goes up at the end, where the word ought to be.
    Jory: { key: 63, pace: 0.112, lilt: 4.6, size: 1.1 },
  },
  tune,
  place: { loops: { brook: 0.4, wind: 0.12 } },
  rooms: {
    'mill': { loops: { brook: 0.22, room: 0.6 } },
    'ferry-house': { loops: { kettle: 0.45, room: 0.5, brook: 0.12 } },
  },
  // One is a boat.
  roofs: { 'mill': 'tiles', 'ferry-house': 'tiles' },
}
