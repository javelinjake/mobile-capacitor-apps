import type { Day } from './types'

/** The one the whole game was built around. The first surge is Britain's record: 2,800 MW, in July 1990. */
export const cupFinal: Day = {
  id: 'cup-final',
  name: 'Cup final',
  picture: 'cup',
  isFree: true,
  seconds: 120,
  clock: { opensAt: 19 * 60, minutesASecond: 1 },
  demand: [[0, 18], [45, 18.4], [60, 18.2], [105, 18.6], [120, 18.8]],
  surges: [
    { name: 'half-time', at: 45, size: 2.8, rise: 5, fade: 9, kettles: '1.4 million kettles' },
    { name: 'full time', at: 105, size: 2.2, rise: 5, fade: 12, kettles: 'Another 1.1 million' },
  ],
  wind: [[0, 7.4], [50, 6.6], [120, 7]],
  gusts: 0.35,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 70, cost: 1.05 },
  words: {
    line: ['The whole country’s watching.', 'The whole country’s thirsty.'],
    forecast: 'Tonight’s forecast',
    report: 'Your evening',
    partOfDay: 'evening',
    wind: 'Eases off by half-time',
    lesson: 'Imports take six seconds to land. Start before the whistle.',
  },
}
