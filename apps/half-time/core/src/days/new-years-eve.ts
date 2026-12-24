import type { Day } from './types'

/** Silence at one minute to midnight, then everything at once. */
export const newYearsEve: Day = {
  id: 'new-years-eve',
  name: 'New Year’s Eve',
  picture: 'firework',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 23 * 60, minutesASecond: 1 },
  demand: [[0, 18], [52, 18.4], [59, 17.2], [62, 17.6], [120, 17.3]],
  surges: [
    { name: 'midnight', at: 60, size: 2.6, rise: 5, fade: 8, kettles: '1.6 million kettles, and the oven' },
    { name: 'the last song', at: 95, size: 1.9, rise: 5, fade: 9, kettles: 'A million more' },
  ],
  wind: [[0, 7], [50, 6.1], [120, 6.3]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 65, cost: 1.05 },
  words: {
    line: ['Silence at 11:59.', 'Everything at midnight.'],
    forecast: 'Tonight’s forecast',
    report: 'Your New Year',
    partOfDay: 'night',
    wind: 'Eases off before midnight',
    lesson: 'You know all of this by now.',
  },
}
