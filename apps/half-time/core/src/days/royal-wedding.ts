import type { Day } from './types'

/** Four surges you can see coming, close together. The reservoir has to last through all of them. */
export const royalWedding: Day = {
  id: 'royal-wedding',
  name: 'Royal wedding',
  picture: 'crown',
  isFree: false,
  seconds: 120,
  clock: { opensAt: 11 * 60, minutesASecond: 1 },
  demand: [[0, 17.5], [120, 17.5]],
  surges: [
    { name: 'the dress', at: 20, size: 2.3, rise: 4, fade: 6, kettles: '800,000 kettles' },
    { name: 'the vows', at: 42, size: 2.3, rise: 4, fade: 6, kettles: '800,000 kettles' },
    { name: 'the balcony', at: 64, size: 2.5, rise: 4, fade: 6, kettles: 'A million kettles' },
    { name: 'the flypast', at: 88, size: 2.8, rise: 4, fade: 8, kettles: '1.1 million kettles' },
  ],
  wind: [[0, 6.6], [120, 6.2]],
  gusts: 0.3,
  nuclear: [[0, 4]],
  controls: ['gas', 'hydro', 'imports'],
  reservoirRefills: true,
  targets: { steady: 60, cost: 1.05 },
  words: {
    line: ['Four big moments, four big brews.', 'Pace yourself.'],
    forecast: 'Today’s forecast',
    report: 'Your morning',
    partOfDay: 'morning',
    wind: 'A light breeze for the flags',
    lesson: 'Four surges on one reservoir. Don’t spend it all on the dress.',
  },
}
