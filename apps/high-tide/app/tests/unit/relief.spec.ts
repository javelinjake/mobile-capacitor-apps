import type { Area, ReliefMap } from '@/lib/drawing/real/relief'
import { beachById } from '@ld/high-tide-core'
import { describe, expect, it } from 'vitest'
import { castleLook, topOf } from '@/lib/castle/look'
import { areaOf, areaRound, createReliefMap, DENSITY, layRelief, RELIEF, shapeParts, STUFF, WHOLE } from '@/lib/drawing/real/relief'

const { castle } = beachById('first-paddle')!
const STANDING = [0, 0, 0, 0, 0]
const ROCK = { x: 80, y: 260, r: 26 }

const at = (x: number, y: number) => (Math.floor((y - RELIEF.top) * DENSITY) * RELIEF.columns + Math.floor(x * DENSITY)) * 2
function tallestIn(map: ReliefMap, { left, right, top, bottom }: Area) {
  let tallest = 0
  for (let row = top; row < bottom; row++) {
    for (let column = left; column < right; column++)
      tallest = Math.max(tallest, map[(row * RELIEF.columns + column) * 2]!)
  }
  return tallest
}

describe.each([0, 1, 2, 3, 4, 5, 6])('the heights of the castle on go %i', (goes) => {
  const look = castleLook('first-paddle', goes)
  const parts = shapeParts([{ round: castle, look }], [ROCK])
  const lay = (fallen: number[], area = WHOLE, map = createReliefMap()) => {
    layRelief(map, area, parts, [fallen])
    return map
  }

  it('stand on its own sand and nowhere else, as tall as it is drawn', () => {
    const map = lay(STANDING)
    expect(tallestIn(map, areaOf(castle)) / (topOf(look).height * castle.r)).toBeCloseTo(1, 0)
    for (const [x, y] of [[castle.x, castle.y - castle.r * 1.5], [castle.x + castle.r * 1.5, castle.y], [20, 600]] as const)
      expect(map[at(x, y)]).toBe(0)
  })

  it('come down with each tower, and leave a heap', () => {
    const [tower] = look.towers
    const round = areaRound(castle.x + tower!.x * castle.r, castle.y + tower!.y * castle.r, tower!.r * castle.r * 0.8)
    const [up, down] = [tallestIn(lay(STANDING), round), tallestIn(lay([1, 0, 0, 0, 0]), round)]
    expect(down).toBeLessThan(up * 0.6)
    expect(down).toBeGreaterThan(2)
  })

  it('are the same laid again where it fell as they are laid from nothing', () => {
    const map = lay(STANDING)
    lay([1, 1, 0.5, 0, 0], areaOf(castle), map)
    const fresh = lay([1, 1, 0.5, 0, 0])
    expect(map.every((height, index) => height === fresh[index])).toBe(true)
  })

  it('know rock from sand', () => {
    const map = lay(STANDING)
    expect(map[at(ROCK.x, ROCK.y)]).toBeGreaterThan(8)
    expect(map[at(ROCK.x, ROCK.y) + 1]).toBe(STUFF.rock)
    expect(map[at(castle.x, castle.y) + 1]).toBe(STUFF.sand)
  })
})
