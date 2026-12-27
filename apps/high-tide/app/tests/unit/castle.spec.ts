import { BEACHES } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { castleLook, topOf } from '@/lib/castle/look'
import { PLANS } from '@/lib/castle/plans'

const GOES = Array.from({ length: PLANS.length * 2 }, (_, index) => index)
const looks = BEACHES.slice(0, 20).flatMap(({ id }) => GOES.flatMap(goes => [0, 1].map(which => ({ id, goes, which, look: castleLook(id, goes, which) }))))

describe('a castle', () => {
  it('is the same every time for the same go, so a clip shows the one that was played', () => {
    expect(castleLook('first-paddle', 3)).toEqual(castleLook('first-paddle', 3))
  })

  it('is on another plan the next go, and has used every plan before it comes round again', () => {
    for (const { id } of BEACHES.slice(0, 20)) {
      const plans = GOES.map(goes => castleLook(id, goes).plan)
      expect(new Set(plans.slice(0, PLANS.length)).size).toBe(PLANS.length)
      plans.slice(1).forEach((plan, index) => expect(plan).not.toBe(plans[index]))
    }
  })

  it('is not the same twice, even when a plan does come round again', () => {
    expect(castleLook('first-paddle', PLANS.length)).not.toEqual(castleLook('first-paddle', 0))
  })

  it('has the four towers and the keep that the rules count, all on its own circle of sand', () => {
    for (const { look } of looks) {
      expect(look.towers).toHaveLength(4)
      for (const { x, y, r } of [...look.towers, ...look.keep])
        expect(Math.hypot(x, y) + r).toBeLessThan(1.15)
    }
  })

  it('has its flag on the tallest thing there is', () => {
    for (const { look } of looks) {
      const tallest = topOf(look).height
      for (const tower of look.towers)
        expect(tower.height).toBeLessThan(tallest)
    }
  })

  it('loses the towers nearest the sea first', () => {
    for (const { look } of looks)
      expect(look.towers.map(({ y }) => y)).toEqual(look.towers.map(({ y }) => y).sort((a, b) => a - b))
  })

  it('has walls that run between towers it has', () => {
    for (const { look } of looks) {
      for (const { between, from, to } of look.curtains) {
        const ends = between.map(index => index < 0 ? look.keep[0]! : look.towers[index]!)
        expect([from, to]).toEqual(ends.map(({ x, y }) => ({ x, y })))
      }
    }
  })
})
