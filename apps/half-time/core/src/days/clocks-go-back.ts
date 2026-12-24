import type { Day } from './types'

/** An hour happens twice, and so does its surge. */
export const clocksGoBack: Day = {
  id: 'clocks-go-back',
  name: 'Clocks go back',
  picture: 'clock',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 60, minutesASecond: 1, goesBack: { at: 60, minutes: 60 } },
  demand: [[0, 15], [60, 14.8], [120, 14.8]],
  surges: [
    { name: 'half past one', at: 30, size: 2.6, rise: 5, fade: 9, kettles: '1.1 million kettles' },
    { name: 'the second half past one', at: 90, size: 2.6, rise: 5, fade: 9, kettles: 'The same 1.1 million' },
  ],
  wind: [[0, 6], [120, 5.4]],
  gusts: 0.35,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 65, cost: 0.75 },
  words: {
    line: ['The late film ends at half one.', 'So does the other late film.'],
    forecast: 'Tonight’s forecast',
    report: 'Your long night',
    partOfDay: 'night',
    wind: 'Drops off a little',
    lesson: 'One o’clock comes round twice tonight. So does the surge.',
  },
}
