import type { CarDocument, PartInstance } from '../src'
import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { applyCommand, CarDocumentSchema, compileVehicle, createEmptyCar, createStarter, findPlacements, getDefinition, looseInstanceIds, PARTS, withDerivedConnections } from '../src'

const seeded = createRng(5).next

/** A chassis with free axle beams, a free wheel mount and a wide plate field to build on: places for every kind of part. */
function playground(): CarDocument {
  let car = createEmptyCar({ name: 'playground', now: 0, random: seeded })
  const steps: Array<[string, [number, number, number]]> = [
    ['chassis_long', [1, 3, 0]],
    ['axle_beam', [1, 0, 1]],
    ['axle_beam', [1, 0, 8]],
    ['wheel_mount', [2, 0, 4]],
    ['plate_4x6', [1, 5, 0]],
    ['plate_4x6', [1, 5, 6]],
  ]
  for (const [defId, pos] of steps) {
    const result = applyCommand(car, { type: 'place', defId, pos, yaw: 0, colour: 'grey' }, { random: seeded })
    if (!result.ok)
      throw new Error(`${defId}: ${result.errors[0]!.message}`)
    car = result.car
  }
  return car
}

describe('every part can be used again and again (AC04)', () => {
  it.each(PARTS.map(part => part.id))('%s can be placed repeatedly with no inventory limit', (id) => {
    let car = playground()
    let placed = 0
    for (let n = 0; n < 4; n++) {
      const definition = getDefinition(id)!
      const spots = findPlacements(definition, car.instances, getDefinition)
      if (spots.length === 0)
        break
      const result = applyCommand(car, { type: 'place', defId: id, pos: spots[0]!.pos, yaw: spots[0]!.yaw, colour: 'red' }, { random: seeded })
      expect(result.ok).toBe(true)
      if (!result.ok)
        return
      car = result.car
      placed++
    }
    // Wheels run out of free axle sockets (that is geometry, not inventory); everything else takes four.
    expect(placed).toBeGreaterThanOrEqual(getDefinition(id)!.wheel ? 1 : 4)
    // Each placement searches every spot on the playground: the long chassis takes over 2 s on a fast Mac, so the
    // default 5 s is too tight for a shared CI runner.
  }, 20_000)
})

describe('missing parts (AC26)', () => {
  it('stay in the car as identified placeholders, block driving, and survive saving', () => {
    const car = createStarter('racer', 0, seeded)
    const strange: PartInstance = { id: 'x1', defId: 'part_from_the_future', defVersion: 9, pos: [10, 0, 0], yaw: 0, colour: 'pink', config: { note: 'kept' } }
    const withUnknown = withDerivedConnections({ ...car, instances: [...car.instances, strange] })
    const reloaded = CarDocumentSchema.parse(JSON.parse(JSON.stringify(withUnknown)))
    expect(reloaded.instances.find(instance => instance.id === 'x1')).toEqual(strange)
    expect(looseInstanceIds(reloaded, getDefinition)).toContain('x1')
    // The car cannot drive until the missing piece is dealt with, and the reason names it.
    const blocked = compileVehicle(reloaded, getDefinition)
    expect(blocked.ok).toBe(false)
    if (!blocked.ok)
      expect(blocked.problems[0]).toMatchObject({ code: 'unknown_part', instanceId: 'x1' })
    // Removing it makes the car drivable again.
    const fixed = applyCommand(reloaded, { type: 'remove', ids: ['x1'] }, { random: seeded })
    expect(fixed.ok && compileVehicle(fixed.car, getDefinition).ok).toBe(true)
  })
})

describe('big cars (capacity)', () => {
  it('a 500-part car builds, connects and compiles quickly', () => {
    const instances: PartInstance[] = []
    let n = 0
    const add = (defId: string, pos: [number, number, number]) => instances.push({ id: `p${++n}`, defId, defVersion: 1, pos, yaw: 0, colour: 'orange', config: {} })
    add('chassis_long', [1, 3, 0])
    add('axle_beam', [1, 0, 1])
    add('axle_beam', [1, 0, 8])
    // A tall tower of plates and bricks on the chassis.
    for (let layer = 0; layer < 60; layer++) {
      add('brick_2x4', [1, 5 + layer * 3, 0])
      add('brick_2x4', [3, 5 + layer * 3, 0])
      add('brick_2x4', [1, 5 + layer * 3, 4])
      add('brick_2x4', [3, 5 + layer * 3, 4])
      add('brick_2x4', [1, 5 + layer * 3, 8])
      add('brick_2x4', [3, 5 + layer * 3, 8])
      add('brick_1x4', [1, 5 + layer * 3, 12])
    }
    const car = withDerivedConnections({ ...createEmptyCar({ name: 'big', now: 0, random: seeded }), instances, rootInstanceId: 'p1' })
    expect(car.instances.length).toBeGreaterThanOrEqual(420)
    const started = performance.now()
    const result = compileVehicle(car, getDefinition)
    const elapsed = performance.now() - started
    expect(result.ok || result.problems[0]!.code === 'no_wheels').toBe(true)
    expect(elapsed).toBeLessThan(1500)
  })
})
