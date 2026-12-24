import { beforeAll, describe, expect, it } from 'vitest'
import { longestWait, playTour, TOUR_HABITS } from '../scripts/tour'
import { economyProblems, HOUSES, MAX_COINS, partsOf, placeOf } from '../src'

const DAY = 24 * 3_600_000

/** The promise of the tour: three years for someone who looks in three times a day. Played right through, once. */
describe('the tour, played three times a day', () => {
  let tour: ReturnType<typeof playTour>
  beforeAll(() => {
    tour = playTour(TOUR_HABITS[1]!, HOUSES.length, 5 * 365)
  }, 120_000)

  it('lasts three years', () => {
    expect(tour.won).toHaveLength(HOUSES.length)
    expect(tour.won.at(-1)! / DAY).toBeGreaterThan(1000)
    expect(tour.won.at(-1)! / DAY).toBeLessThan(1200)
  })

  it('takes about a month in each house, the last as much as the first', () => {
    const lengths = tour.won.map((at, index) => (at - (tour.won[index - 1] ?? 0)) / DAY)
    for (const days of lengths) {
      expect(days).toBeGreaterThan(20)
      expect(days).toBeLessThan(40)
    }
  })

  it('has a new race about every day, and never a wait of more than three days for one', () => {
    expect(tour.races.length).toBeGreaterThanOrEqual(HOUSES.length * 30)
    expect(longestWait(tour) / DAY).toBeLessThanOrEqual(3)
  })

  it('gives enough cogs for every part to get good, and not for all to be the best', () => {
    const levels = partsOf(tour.state).map(part => part.level)
    expect(levels).toHaveLength(HOUSES.length)
    expect(Math.min(...levels)).toBeGreaterThanOrEqual(3)
    expect(levels.some(level => level < 5)).toBe(true)
  })

  it('leaves a save the game accepts, well inside the most coins it can hold', () => {
    expect(economyProblems(tour.state, placeOf(tour.state).balance)).toEqual([])
    expect(tour.richest).toBeLessThan(MAX_COINS / 5)
  })
})

/** The other two ways of playing, over the first few houses: the pace is the same in the last as in the first. */
describe('other ways of playing', () => {
  it.each([[TOUR_HABITS[0]!, 18, 32], [TOUR_HABITS[2]!, 26, 45]] as const)('%o also take about a month a house', (habit, least, most) => {
    const { won } = playTour(habit, 4, 365)
    expect(won).toHaveLength(4)
    expect(won[3]! / 4 / DAY).toBeGreaterThan(least)
    expect(won[3]! / 4 / DAY).toBeLessThan(most)
  }, 60_000)
})
