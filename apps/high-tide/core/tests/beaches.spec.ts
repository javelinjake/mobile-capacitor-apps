import type { Scoop } from '../src'
import { describe, expect, it } from 'vitest'
import SOLUTIONS from '../solutions/beaches.json' with { type: 'json' }
import { BEACHES, groupOf, GROUPS, makeScoop, readScoops, runTide, scoopsFor, shapeSand, writeScoops } from '../src'

/**
 * The most useful test in the game: a small change to the water that breaks a beach shows up here, by name. When one
 * goes red, change that beach's waves and solve it again (`pnpm --filter @ld/high-tide-core solve`).
 */
const solutions = SOLUTIONS as Record<string, { left: number, scoops: Scoop[] }>

describe('the beaches', () => {
  it('are forty to start with and forty more, each with its own name', () => {
    expect(GROUPS.map(({ beaches }) => beaches.length)).toEqual([10, 10, 10, 10, 20, 20])
    expect(new Set(BEACHES.map(({ id }) => id)).size).toBe(80)
    expect(new Set(BEACHES.map(({ name }) => name)).size).toBe(80)
  })

  it.each(BEACHES.map(beach => [beach.id, beach] as const))('%s is lost by doing nothing, and its solution still saves half', (id, beach) => {
    const { scoops, left } = solutions[id]!

    expect(scoops).toHaveLength(beach.best)
    expect(beach.best).toBeLessThanOrEqual(scoopsFor(beach))
    expect(runTide(beach, []).left).toBe(0)
    expect(runTide(beach, scoops).left).toBeCloseTo(left, 0)
    expect(left).toBeGreaterThanOrEqual(50)
  })

  it.each(BEACHES.map(beach => [beach.id, beach] as const))('%s has its castles and rocks on the sand, clear of each other', (_, beach) => {
    const castles = beach.otherCastle ? [beach.castle, beach.otherCastle] : [beach.castle]
    const things = [...castles, ...(beach.rocks ?? [])]

    for (const { x, y, r } of castles) {
      expect(x - r).toBeGreaterThanOrEqual(20)
      expect(x + r).toBeLessThanOrEqual(370)
      expect(y + r).toBeLessThanOrEqual(570)
    }
    things.forEach((one, index) => things.slice(index + 1).filter(two => castles.includes(one) || castles.includes(two)).forEach((two) => {
      expect(Math.hypot(one.x - two.x, one.y - two.y)).toBeGreaterThan(one.r + two.r)
    }))
  })

  it.each(BEACHES.filter(({ rocks }) => rocks).map(beach => [beach.id, beach] as const))('%s keeps its rocks and castle whatever is dug', (_, beach) => {
    const all = Array.from({ length: 10 }, (_, index) => makeScoop({ x: 20 + index * 38, y: 340 }, { x: 40 + index * 38, y: 400 }, index % 2 === 0))
    const { rock, sand } = shapeSand(beach, [...all, makeScoop(beach.castle, { x: beach.castle.x + 60, y: beach.castle.y }, true)])

    expect(rock.every((isRock, square) => !isRock || sand[square] === 0)).toBe(true)
  })

  it('get harder: each free group takes more scoops than the last', () => {
    const average = GROUPS.map(({ beaches }) => beaches.reduce((sum, { best }) => sum + best, 0) / beaches.length)

    expect(average[1]).toBeGreaterThan(average[0]!)
    expect(average[2]).toBeGreaterThan(average[1]!)
    expect(average[3]).toBeGreaterThan(average[2]!)
  })

  it('can each be beaten with the fewest scoops in whole units, which is all a finger can do', () => {
    const inWhole = (scoop: Scoop) => makeScoop({ x: scoop.x1, y: scoop.y1 }, { x: scoop.x2, y: scoop.y2 }, scoop.dig)
    const missed = BEACHES.filter(beach => runTide(beach, solutions[beach.id]!.scoops.map(inWhole)).left < 50)

    expect(missed.map(({ id }) => id)).toEqual([])
    expect(BEACHES.every(beach => readScoops(writeScoops(solutions[beach.id]!.scoops.map(inWhole)))?.length === beach.best)).toBe(true)
  })

  it('are each in one group', () => {
    expect(BEACHES.every(beach => groupOf(beach)?.beaches.includes(beach))).toBe(true)
  })
})
