import { describe, expect, it } from 'vitest'
import { longestGap, play } from '../scripts/pacing'

const MINUTE = 60_000

/** The first ten minutes are the product's promise: these are its limits, whatever the prices become. */
describe('the first ten minutes', () => {
  it('always have something to buy within a minute, for a player who keeps tapping', () => {
    for (const seed of [7, 8, 9]) {
      const { purchases, tracks } = play(5, 11, seed)
      expect(purchases[0]).toBeLessThan(10_000)
      expect(purchases.filter(at => at < MINUTE).length).toBeGreaterThan(12)
      expect(purchases.length).toBeGreaterThan(60)
      expect(longestGap(purchases, 10 * MINUTE).gap).toBeLessThan(MINUTE)
      expect(tracks.flyover).toBeGreaterThan(MINUTE)
      expect(tracks.flyover).toBeLessThan(2 * MINUTE)
      expect(tracks.desk).toBeLessThan(6 * MINUTE)
      // The big one arrives near the end of the ten minutes, not before half way.
      expect(tracks.hallway).toBeGreaterThan(7 * MINUTE)
      expect(tracks.hallway).toBeLessThan(10.5 * MINUTE)
    }
  })

  it('reach every track for a player who spends the moment they can and never saves', () => {
    const { purchases, tracks } = play(5, 12, 7, false)
    expect(longestGap(purchases, 10 * MINUTE).gap).toBeLessThan(MINUTE)
    expect(tracks.flyover).toBeLessThan(2.5 * MINUTE)
    expect(tracks.hallway).toBeLessThan(11 * MINUTE)
  })

  it('still move on for someone tapping gently', () => {
    const { purchases, tracks } = play(2.5, 10)
    expect(longestGap(purchases, 10 * MINUTE).gap).toBeLessThan(MINUTE)
    expect(tracks.flyover).toBeLessThan(4 * MINUTE)
    expect(tracks.desk).toBeLessThan(10 * MINUTE)
  })

  it('never make tapping compulsory: the cars alone still build circuits', () => {
    const { tracks } = play(0, 45)
    expect(tracks.flyover).toBeLessThan(20 * MINUTE)
    expect(tracks.desk).toBeLessThan(35 * MINUTE)
  })
})
