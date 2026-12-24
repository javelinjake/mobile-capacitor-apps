import type { Day } from './types'

/** Far too much wind and hardly any demand, so too much power is the problem. Then the wind drops. */
export const windySunday: Day = {
  id: 'windy-sunday',
  name: 'Windy Sunday',
  picture: 'windmill',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 10 * 60, minutesASecond: 2 },
  demand: [[0, 15], [120, 15]],
  surges: [],
  wind: [[0, 8], [35, 11], [60, 11.4], [78, 5.6], [120, 6.6]],
  gusts: 0.4,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 46, cost: 0.37 },
  words: {
    line: ['Blowing a gale out there.', 'Everybody’s stayed in bed.'],
    forecast: 'Today’s forecast',
    report: 'Your Sunday',
    partOfDay: 'morning',
    wind: 'Far too much, then it drops at noon',
    lesson: 'Too much power is a problem too. Turn the gas down early.',
  },
}
