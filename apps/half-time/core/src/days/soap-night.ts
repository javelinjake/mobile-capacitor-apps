import type { Day } from './types'

/** Two small surges in the ad breaks, and hydro to meet them with. */
export const soapNight: Day = {
  id: 'soap-night',
  name: 'Soap night',
  picture: 'telly',
  isFree: true,
  seconds: 120,
  clock: { opensAt: 19 * 60 + 30, minutesASecond: 1 },
  demand: [[0, 17], [120, 17.4]],
  surges: [
    { name: 'the first ad break', at: 35, size: 2.5, rise: 4, fade: 6, kettles: '900,000 kettles' },
    { name: 'the second ad break', at: 80, size: 2.8, rise: 4, fade: 6, kettles: 'Another million' },
  ],
  wind: [[0, 6], [120, 5.8]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro'],
  reservoirRefills: true,
  targets: { steady: 70, cost: 1.0 },
  words: {
    line: ['Somebody’s about to find out.', 'Nobody moves till the adverts.'],
    forecast: 'Tonight’s forecast',
    report: 'Your evening',
    partOfDay: 'evening',
    wind: 'A light breeze',
    lesson: 'Hydro’s quick, and it runs out. Save it for the adverts.',
  },
}
