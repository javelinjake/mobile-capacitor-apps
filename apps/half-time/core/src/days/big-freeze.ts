import type { Day } from './types'

/** High demand all day, and a reservoir that is frozen over: what is in it is all there is. */
export const bigFreeze: Day = {
  id: 'big-freeze',
  name: 'The big freeze',
  picture: 'snowflake',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 6 * 60, minutesASecond: 6 },
  demand: [[0, 18.5], [40, 19.5], [80, 19.5], [120, 20]],
  surges: [
    { name: 'breakfast', at: 30, size: 2.4, rise: 6, fade: 10, kettles: 'Every kettle, and every heater' },
    { name: 'teatime', at: 95, size: 2.6, rise: 6, fade: 10, kettles: 'Every oven, and every heater' },
  ],
  wind: [[0, 5.5], [60, 4.5], [120, 4.8]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: false,
  targets: { steady: 62, cost: 1.47 },
  words: {
    line: ['Minus nine, and the lake’s solid.', 'What’s in the reservoir is it.'],
    forecast: 'Today’s forecast',
    report: 'Your day',
    partOfDay: 'day',
    wind: 'Hardly any',
    lesson: 'The reservoir won’t refill today. Spend it once.',
  },
}
