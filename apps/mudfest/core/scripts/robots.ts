import type { FieldIndex } from '../src/index'
import type { Habits } from './robot'
import process from 'node:process'
import { muddyShare } from '../src/index'
import { BEST, CARELESS, NOTHING, robotWeekend } from './robot'

/** Ten organisers, some weekends each, on every field. Run it after changing any number: `pnpm robots [weekends] [field]`. */
const ROBOTS: Record<string, Habits> = {
  'does nothing': NOTHING,
  'careless': CARELESS,
  'best': BEST,
  'best, no boards': { ...BEST, boards: false },
  'best, mud wins': { ...BEST, boards: false, slides: 0, tractor: false, pulls: false, straw: false },
  'best, no tractor': { ...BEST, tractor: false },
  'best, no slide': { ...BEST, slides: 0 },
  'best, no mud play': { ...BEST, slides: 0, tractor: false, pulls: false },
  'best, no crews': { ...BEST, crews: false, straw: false },
  'best, small bands': { ...BEST, bigBands: false },
  'best, no pulling': { ...BEST, pulls: false },
  'best, pays its way': { ...BEST, answers: 'paid' },
  'best, two slides': { ...BEST, slides: 2 },
}

const weekends = Number(process.argv[2] ?? 6)
const fields = process.argv[3] ? [Number(process.argv[3]) as FieldIndex] : [0, 1, 2] as const
const only = process.argv[4]
// On its own this takes a few minutes. Several at once, one name each, is quicker.
for (const field of fields) {
  console.info(`\nField ${field}`)
  for (const [name, habits] of Object.entries(ROBOTS)) {
    if (only && !only.split('|').includes(name) && only !== 'all')
      continue
    const began = performance.now()
    const days = [0, 1, 2].map(() => ({ stars: 0, mood: 0, mud: 0 }))
    let money = 0
    const tally = { pulled: 0, stuck: 0, flops: 0, rides: 0, shifted: 0 }
    for (let seed = 1; seed <= weekends; seed++) {
      const { weekend, results } = robotWeekend(seed, habits, field, (w) => {
        if (w.phase === 'night')
          days[w.day]!.mud += muddyShare(w) / weekends
      })
      money += weekend.money / weekends
      results.forEach((result, day) => {
        days[day]!.stars += result.stars / weekends
        days[day]!.mood += result.mood / weekends
        for (const key of Object.keys(tally) as (keyof typeof tally)[])
          tally[key] += result.tally[key] / weekends
      })
    }
    const stars = days.reduce((sum, day) => sum + day.stars, 0)
    console.info([
      name.padEnd(20),
      stars.toFixed(1).padStart(4),
      days.map(day => `${(day.mood * 100).toFixed(0)}/${(day.mud * 100).toFixed(0)}%`).join(' ').padEnd(24),
      `£${money.toFixed(0)}`.padStart(8),
      Object.entries(tally).map(([key, value]) => `${key} ${value.toFixed(0)}`).join(', '),
      `${((performance.now() - began) / weekends / 1000).toFixed(1)}s`,
    ].join('  '))
  }
}
