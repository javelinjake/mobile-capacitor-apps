import type { Day } from './types'

/** Fans and freezers climb all day while the wind dies. A long climb rather than a spike. */
export const heatwave: Day = {
  id: 'heatwave',
  name: 'Heatwave',
  picture: 'sun',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 8 * 60, minutesASecond: 5 },
  demand: [[0, 15], [20, 15.4], [60, 16.8], [92, 18.4], [120, 18.4]],
  surges: [
    { name: 'home time', at: 90, size: 2.5, rise: 5, fade: 12, kettles: '1.2 million fans' },
  ],
  wind: [[0, 5], [60, 3.8], [92, 2.4], [120, 2.3]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 60, cost: 1.3 },
  words: {
    line: ['Thirty-four degrees in Milkwell.', 'Every fan in the country’s on.'],
    forecast: 'Today’s forecast',
    report: 'Your day',
    partOfDay: 'day',
    wind: 'Dies away by teatime',
    lesson: 'A long climb needs a long run-up. Keep the gas moving.',
  },
}
