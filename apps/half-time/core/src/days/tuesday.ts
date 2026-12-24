import type { Day } from './types'

/** A gentle teatime rise, with gas and nothing else. It teaches one thing: gas is slow, so lead it. */
export const tuesday: Day = {
  id: 'tuesday',
  name: 'An ordinary Tuesday',
  picture: 'house',
  isFree: true,
  seconds: 120,
  clock: { opensAt: 16 * 60 + 30, minutesASecond: 1 },
  demand: [[0, 16], [50, 16.6], [80, 17.2], [120, 17]],
  surges: [
    { name: 'teatime', at: 45, size: 2.5, rise: 14, fade: 40, kettles: 'Two million ovens' },
  ],
  wind: [[0, 5.4], [120, 5]],
  gusts: 0.2,
  nuclear: [[0, 4]],
  controls: ['gas'],
  reservoirRefills: true,
  targets: { steady: 70, cost: 1.12 },
  words: {
    line: ['Nothing’s on. Nobody’s out.', 'Tea’s at quarter past five.'],
    forecast: 'Tonight’s forecast',
    report: 'Your teatime',
    partOfDay: 'teatime',
    wind: 'Steady, for once',
    lesson: 'Gas takes ten seconds to climb 1 GW. Start before you need it.',
  },
}
