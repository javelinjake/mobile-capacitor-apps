import { addDays } from '@ld/utils/date/local-time'
import { describe, expect, it } from 'vitest'
import { FIELDS, flockBy, GROUPS, MOST_SHEEP, openTrial, openUp, stepFlock, trialFor } from '../src'
import { createRobot, playField, playFlock, QUICK, SLOW } from '../src/robot'

// `pnpm --filter @ld/thatll-do-core robot` plays every field twenty times and takes a minute. This is one go at each.
describe('the thirty fields', () => {
  it.each(FIELDS.map(field => [field.id, field.name, field] as const))('%i, %s: a robot gets everyone home in half the time', (id, _, field) => {
    const { home, count, seconds } = playField(field, flockBy(id), `${id} go 0`, id % 2 ? QUICK : SLOW, field.seconds)
    expect(home).toBe(count)
    expect(seconds).toBeLessThanOrEqual(field.seconds / 2)
  })

  it('still works at thirty steps a second, on a slow phone', () => {
    const { field, flock } = openUp(FIELDS[4], 50, 'slow phone')
    const robot = createRobot(SLOW)
    while (flock.home.includes(0) && flock.seconds < 45)
      stepFlock(flock, field, robot.think(flock, field, 1 / 30), 1 / 30)
    expect(flock.home.includes(0)).toBe(false)
  })

  it('go up in order, give everyone at least thirty seconds, and add up to three hundred', () => {
    expect(FIELDS.map(field => field.id)).toEqual(Array.from({ length: 30 }, (_, i) => i + 1))
    expect(flockBy(30)).toBe(MOST_SHEEP)
    expect(flockBy(10)).toBeGreaterThanOrEqual(100)
    expect(flockBy(20)).toBeGreaterThanOrEqual(GROUPS[2].needs)
    for (const { seconds } of FIELDS) {
      expect(seconds).toBeGreaterThanOrEqual(30)
      expect(seconds).toBeLessThanOrEqual(240)
    }
  })

  it('start with nobody home, nobody in a bush, and the lambs and rams they say', () => {
    for (const plan of FIELDS) {
      const { flock } = openUp(plan, flockBy(plan.id), 'count')
      expect(flock.home.includes(1)).toBe(false)
      expect(flock.kind.filter(kind => kind === 1)).toHaveLength(plan.lambs ?? 0)
      expect(flock.kind.filter(kind => kind === 2)).toHaveLength(plan.rams ?? 0)
    }
  })
})

describe('the weekly trials', () => {
  const weeks = Array.from({ length: 8 }, (_, i) => addDays('2026-12-28', i * 7))

  it.each(weeks)('%s can be finished', (week) => {
    const plan = trialFor(week)
    const { home, seconds } = playFlock(openTrial(plan), QUICK, plan.seconds)
    expect(home).toBe(60)
    expect(seconds).toBeLessThan(plan.seconds / 2)
  })

  it('are the same for everyone in a week, and different the next', () => {
    expect(trialFor(weeks[0])).toEqual(trialFor(weeks[0]))
    expect(openTrial(trialFor(weeks[0])).flock.x).toEqual(openTrial(trialFor(weeks[0])).flock.x)
    expect(trialFor(weeks[1]).name).not.toBe(trialFor(weeks[0]).name)
    expect(openTrial(trialFor(weeks[1])).flock.x).not.toEqual(openTrial(trialFor(weeks[0])).flock.x)
  })
})
