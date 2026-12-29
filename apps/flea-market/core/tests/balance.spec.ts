import type { RobotId } from '../src/robots'
import { describe, expect, it } from 'vitest'
import { playGame, ROBOTS } from '../src/robots'

/** The middle of this many games barely moves with more. `pnpm --filter @ld/flea-market-core robots` plays 200. */
const GAMES = 15
const TIMEOUT = 60_000

function daysToOpen(id: RobotId): number {
  const { asksFor } = ROBOTS.find(robot => robot.id === id)!
  const days = Array.from({ length: GAMES }, (_, game) => playGame(game + 1, asksFor).days).sort((a, b) => a - b)
  return days[Math.floor(GAMES / 2)]!
}

describe('how long it takes to open the doors', () => {
  it('is 40 days or fewer for somebody who has learned the people', () => {
    expect(daysToOpen('learned')).toBeLessThanOrEqual(40)
  }, TIMEOUT)

  it('is 60 days or fewer for somebody who takes every first offer', () => {
    expect(daysToOpen('first')).toBeLessThanOrEqual(60)
  }, TIMEOUT)

  it('is longer for somebody who always starts at double than for somebody who asks a fifth over', () => {
    expect(daysToOpen('double')).toBeGreaterThan(daysToOpen('fifth'))
  }, TIMEOUT)
})
