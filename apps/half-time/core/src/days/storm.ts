import type { Day } from './types'

/** The wind climbs all evening and then switches off to protect itself. Never trust one source. */
export const storm: Day = {
  id: 'storm',
  name: 'The storm',
  picture: 'storm',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 18 * 60, minutesASecond: 2 },
  demand: [[0, 18], [60, 18.6], [120, 18]],
  surges: [],
  wind: [[0, 6], [46, 9], [55, 5.8], [80, 7.8], [89, 4.1], [120, 4.2]],
  gusts: 0.45,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 55, cost: 1.05 },
  words: {
    line: ['Batten down the trampolines.', 'The wind’s great till it isn’t.'],
    forecast: 'Tonight’s forecast',
    report: 'Your evening',
    partOfDay: 'evening',
    wind: 'Climbs, then cuts out. Twice',
    lesson: 'A turbine stops itself in a storm. Have the gas ready.',
  },
}
