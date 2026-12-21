// @vitest-environment node
import type { CarDocument, PartInstance } from '@ld/brick-car-core'
import { createEmptyCar, findPlacements, getDefinition, withDerivedConnections } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { compile, flatWorld, run } from './helpers'

/** A long chassis with beams (two wheels each) and, for odd counts, one wheel mount (one wheel) under it. */
export function wheelFixture(wheels: number): CarDocument {
  const car = createEmptyCar({ name: `${wheels} wheels`, now: 0, random: () => 0.5 })
  const instances: PartInstance[] = []
  let n = 0
  const add = (defId: string, pos: [number, number, number], colour = 'orange') => {
    const instance: PartInstance = { id: `p${++n}`, defId, defVersion: 1, pos, yaw: 0, colour, config: {} }
    instances.push(instance)
    return instance
  }
  add('chassis_long', [1, 3, 0])
  const beams = Math.floor(wheels / 2)
  for (let i = 0; i < beams; i++)
    add('axle_beam', [1, 0, 1 + i * 3 + (i === beams - 1 && beams > 3 ? 0 : 0)])
  if (wheels % 2 === 1)
    add('wheel_mount', [2, 0, beams === 0 ? 5 : 1 + beams * 3])
  const wheel = getDefinition('wheel_road')!
  for (const spot of findPlacements(wheel, instances, getDefinition)) {
    if (instances.filter(i => i.defId === 'wheel_road').length >= wheels)
      break
    add('wheel_road', spot.pos, 'black').yaw = spot.yaw
  }
  return withDerivedConnections({ ...car, instances, rootInstanceId: 'p1' })
}

describe('wheel count fixtures', () => {
  it.each([1, 3, 4, 6, 8])('a %i-wheel car compiles and simulates without blowing up', async (count) => {
    const vehicle = compile(wheelFixture(count))
    expect(vehicle.wheels).toHaveLength(count)
    const { world, car } = await flatWorld(vehicle)
    const state = run(world, car, 2, { throttle: 1 })
    expect(Number.isFinite(state.position[0]) && Number.isFinite(state.position[1]) && Number.isFinite(state.position[2])).toBe(true)
    expect(state.position[1]).toBeGreaterThan(-0.5)
  })
})
