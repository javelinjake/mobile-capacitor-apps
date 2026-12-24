import type { Day } from './types'

/** A nuclear station drops out with no warning, so something has to be kept in reserve. */
export const tripped: Day = {
  id: 'tripped',
  name: 'Something’s tripped',
  picture: 'plug',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 17 * 60, minutesASecond: 1 },
  demand: [[0, 18], [120, 18.4]],
  surges: [
    { name: 'the six o’clock news', at: 86, size: 2.8, rise: 5, fade: 10, kettles: 'A million kettles' },
  ],
  wind: [[0, 6.6], [120, 6.4]],
  gusts: 0.3,
  nuclear: [[0, 4], [45, 4], [45.5, 1.7]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 68, cost: 1.21 },
  words: {
    line: ['A quiet one tonight, apparently.', 'Keep something back anyway.'],
    forecast: 'Tonight’s forecast',
    report: 'Your evening',
    partOfDay: 'evening',
    wind: 'Steady all evening',
    lesson: 'Never be caught with an empty reservoir.',
  },
}
