import { describe, expect, it } from 'vitest'
import { ACROSS, runTide, SEA, shapeSand, startTide, stepTide, tideSteps, WAVES } from '../src'
import { checksum } from '../src/tide/checksum'
import { PROTOTYPE_BEACHES } from './prototype-beaches'
import prototype from './prototype.json' with { type: 'json' }
import { CLOSED, dig, flatBox, lean, pile, plainBeach, pour, totalWater } from './test-helpers'

describe('water on a flat, closed beach', () => {
  it('never appears or disappears', () => {
    const tide = flatBox()
    pour(tide, { x: 3, y: 3, amount: 10 })

    for (let step = 0; step < 600; step++)
      stepTide(tide, CLOSED)

    // Still ten buckets' worth, spread out. Water leaking away is the commonest bug in this kind of code.
    expect(totalWater(tide)).toBeCloseTo(10, 6)
  })

  it('stays still when it is already level', () => {
    const tide = flatBox()
    tide.water.fill(0.5)

    for (let step = 0; step < 600; step++)
      stepTide(tide, CLOSED)

    expect([...tide.water].every(depth => depth === 0.5)).toBe(true)
  })
})

describe('the tide', () => {
  const layout = [pile(150, 330, 215, 320), dig(60, 380, 120, 420), pile(250, 350, 300, 390)]

  it('is the same every time for the same scoops', () => {
    const [first, second] = [runTide(plainBeach(), layout), runTide(plainBeach(), layout)]
    expect(second.water).toEqual(first.water)
    expect(second.sand).toEqual(first.sand)
    expect(second.left).toBe(first.left)
  })

  it.each(prototype.runs.map(run => [`${run.beach}, ${run.scoops.length} scoops`, run] as const))('matches the prototype to the last bit: %s', (_, run) => {
    const tide = runTide(PROTOTYPE_BEACHES[run.beach]!, run.scoops)
    expect({ left: tide.left, steps: tide.step, wave: tide.wave }).toEqual({ left: run.left, steps: run.steps, wave: run.wave })
    expect(checksum(tide.water, tide.sand, tide.right, tide.down)).toBe(run.sum)
  })

  it('floods the left and the right the same on a beach that is the same on both sides', () => {
    const tide = startTide(plainBeach({ rocks: [{ x: 100, y: 300, r: 28 }, { x: 290, y: 300, r: 28 }] }), [pile(160, 340, 230, 340)])
    for (let step = 0; step < 400; step++)
      stepTide(tide)
    expect(lean(tide.water)).toBeLessThan(1e-3)
  })

  it('is over early when the castle has gone, and says which wave took it', () => {
    const beach = plainBeach({ waves: [2, 3, 3.5, 3.5, 3.5, 3.5, 3.5, 3.5] })
    const tide = runTide(beach, [])
    expect(tide.left).toBe(0)
    expect(tide.step).toBeLessThan(tideSteps(beach) / 2)
    expect(tide.wave).toBe(Math.floor((tide.step - 1 - WAVES.first) / WAVES.apart) + 1)
  })
})

describe('sand under water', () => {
  it('never grows, and a wall never goes below the beach', () => {
    const layout = [pile(130, 300, 200, 300), pile(190, 320, 260, 310), dig(90, 400, 90, 460)]
    const tide = startTide(plainBeach({ waves: [2, 3, 3.5] }), layout)
    const before = Float64Array.from(tide.sand)
    while (!tide.isOver) {
      stepTide(tide)
      tide.sand.forEach((height, square) => {
        if (height > before[square]! || (before[square]! > 0 && height < 0) || (before[square]! < 0 && height !== before[square]!))
          throw new Error(`Square ${square} went from ${before[square]} to ${height}`)
      })
    }
    expect(tide.sand.some((height, square) => height < before[square]!)).toBe(true)
  })
})

describe('a second push', () => {
  it('brings more water up the beach', () => {
    const [once, twice] = [plainBeach({ waves: [1.6] }), plainBeach({ waves: [1.6], isDouble: true })].map((beach) => {
      const tide = startTide(beach, [])
      let most = 0
      while (!tide.isOver) {
        stepTide(tide)
        most = Math.max(most, tide.water.subarray(SEA * ACROSS).reduce((sum, depth) => sum + depth, 0))
      }
      return most
    })
    expect(twice!).toBeGreaterThan(once! * 1.1)
  })
})

describe('two castles', () => {
  const beach = plainBeach({ castle: { x: 110, y: 470, r: 36 }, otherCastle: { x: 280, y: 470, r: 36 }, waves: [1.6, 2.2] })

  it('counts the one with less left', () => {
    const tide = runTide(beach, [pile(75, 400, 145, 400), pile(80, 375, 150, 375)])
    expect(tide.castles[0]!.left).toBeGreaterThan(tide.castles[1]!.left)
    expect(tide.left).toBe(tide.castles[1]!.left)
  })
})

describe('a river', () => {
  it('runs down to the sea before any wave arrives', () => {
    const tide = startTide(plainBeach({ springs: [{ x: 100, y: 560, r: 16, flow: 2 }], waves: [] }), [])
    for (let step = 0; step < 150; step++)
      stepTide(tide)
    const column = 10
    expect(tide.water[40 * ACROSS + column]).toBeGreaterThan(0.01)
  })
})

describe('shaping the sand', () => {
  const beach = plainBeach({ rocks: [{ x: 120, y: 300, r: 28 }] })

  it('leaves the rock, the castle and the sea alone', () => {
    const { sand, rock } = shapeSand(beach, [pile(90, 300, 150, 300), dig(160, 470, 230, 470), pile(195, 100, 195, 160)])
    expect([...sand].some((height, square) => rock[square] && height !== 0)).toBe(false)
    expect(sand[47 * ACROSS + 19]).toBe(0)
    expect(sand.subarray(0, SEA * ACROSS).every(height => height === 0)).toBe(true)
  })

  it('digging through a wall takes it away, and piling on a channel fills it in', () => {
    const middle = 35 * ACROSS + 19
    const wall = pile(160, 355, 230, 355)
    const channel = dig(160, 355, 230, 355)
    expect(shapeSand(beach, [wall]).sand[middle]).toBeGreaterThan(1)
    expect(shapeSand(beach, [wall, channel]).sand[middle]).toBeLessThan(-0.9)
    expect(shapeSand(beach, [channel, wall]).sand[middle]).toBeGreaterThan(1)
  })

  it('a tap makes a round lump', () => {
    const { sand } = shapeSand(beach, [pile(195, 355, 195, 355)])
    expect(sand[35 * ACROSS + 19]).toBeGreaterThan(1)
    expect(sand[35 * ACROSS + 23]).toBe(0)
  })
})
