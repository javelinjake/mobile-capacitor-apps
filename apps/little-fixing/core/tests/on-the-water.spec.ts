import type { SightId } from '../src/play/on-the-water'
import { describe, expect, it } from 'vitest'
import { goesBy, SIGHTS, sightsNow } from '../src/play/on-the-water'
import { monthOf } from '../src/rules/calendar'
import { sightWords } from '../src/story/villages/nether-creak/on-the-water'
import { LONGEST_AT_THE_BOTTOM } from './save-with'

/** Goes over this many times, five minutes apart, from ten in the morning. */
function crossings(day: number, times: number, seed = 1, from = 10 * 60) {
  const seen: SightId[] = []
  for (let time = 0; time < times; time++)
    seen.push(goesBy({ seed, day, minute: from + time * 5 }, seen))
  return seen
}

describe('what goes by on the pond', () => {
  it('is never anything that went by in the last three crossings', () => {
    // 1. Set up: a day in every month, in ten villages, in the middle of the day and very late
    const days = Array.from({ length: 12 }, (_, month) => month * 7 + 3)
    const all = days.flatMap(day => Array.from({ length: 10 }, (_, seed) => [[day, seed, 600], [day, seed, 1500]] as const).flat())

    // 2. Do one thing: go over twelve times in each
    const seen = all.map(([day, seed, from]) => crossings(day, 12, seed, from))

    // 3. Check: whatever you have just seen is not what you see next, nor the time after, nor the one after that
    for (const sights of seen)
      expect(sights.filter((id, index) => sights.slice(Math.max(0, index - 3), index).includes(id))).toEqual([])
  })

  it('changes with the month and the hour', () => {
    // 1. Set up: noon in July and in January, and midnight in July
    const [july, january, late] = [{ day: 18, minute: 720 }, { day: 60, minute: 720 }, { day: 18, minute: 1440 }]
    expect([monthOf(july.day), monthOf(january.day)]).toEqual(['July', 'January'])

    // 2. Do one thing: ask what could go by
    const [summer, winter, night] = [july, january, late].map(sightsNow)

    // 3. Check: ducklings and dragonflies in the summer, a robin on the ice in the winter, and the moon only at night
    expect(summer).toEqual(expect.arrayContaining(['ducklings', 'dragonfly']))
    expect(winter).toContain('robin')
    expect(winter).not.toContain('ducklings')
    expect([summer!.includes('moon'), night!.includes('moon')]).toEqual([false, true])
  })

  it('has something for every hour of the year, more of it than you have just seen', () => {
    // 1. Set up: every hour of a day in every month
    const hours = Array.from({ length: 12 }, (_, month) => Array.from({ length: 21 }, (__, hour) => ({ day: month * 7 + 1, minute: (hour + 6) * 60 }))).flat()

    // 2. Do one thing: count what could go by in each
    const least = Math.min(...hours.map(now => sightsNow(now).length))

    // 3. Check: at least one that is not one of the last three
    expect(least).toBeGreaterThan(3)
  })

  it('goes on the line at the bottom in a few words', () => {
    // 1. Set up: everything there is to see
    const ids = SIGHTS.map(({ id }) => id)

    // 2. Do one thing: read what is said about each
    const words = ids.map(id => sightWords[id])

    // 3. Check: each has its own, and all of them fit
    expect(new Set(words).size).toBe(SIGHTS.length)
    expect(words.filter(line => line.length > LONGEST_AT_THE_BOTTOM)).toEqual([])
  })
})
