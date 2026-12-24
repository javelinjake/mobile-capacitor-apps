import type { Day } from './types'

/** Every oven at once, then nobody moves for hours. A cliff as well as a climb. */
export const christmasDinner: Day = {
  id: 'christmas-dinner',
  name: 'Christmas dinner',
  picture: 'pudding',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 11 * 60, minutesASecond: 2 },
  demand: [[0, 16], [28, 16.4], [62, 17], [74, 14], [120, 14]],
  surges: [
    { name: 'noon', at: 30, size: 3.6, rise: 12, fade: 40, kettles: 'A turkey in every oven' },
  ],
  wind: [[0, 6], [120, 5.6]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 55, cost: 0.95 },
  words: {
    line: ['A turkey in every oven at noon.', 'Then nobody moves for hours.'],
    forecast: 'Today’s forecast',
    report: 'Your Christmas',
    partOfDay: 'afternoon',
    wind: 'Still, and very cold',
    lesson: 'What goes up at noon comes down at two. Turn it off in time.',
  },
}
