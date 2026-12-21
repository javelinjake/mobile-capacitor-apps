import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { applyCommand, CarDocumentSchema, compileVehicle, createStarter, deriveConnections, directionDelta, duplicateCar, getDefinition, suggestDuplicateOffset, withDerivedConnections } from '../src'

const seeded = createRng(11).next

/** A car that is not a conventional one: mixed wheels, one-sided extra mount, a lopsided body. */
function oddCar() {
  let car = createStarter('racer', 0, seeded)
  const front = car.wheelGroups.find(group => group.steer)!
  const swap = applyCommand(car, { type: 'swap-wheels', ids: front.instanceIds, defId: 'wheel_offroad' }, { random: seeded })
  if (!swap.ok)
    throw new Error('swap failed')
  car = swap.car
  const lopsided = applyCommand(car, { type: 'place', defId: 'brick_2x2', pos: [1, 8, 1], yaw: 0, colour: 'red' }, { random: seeded })
  if (!lopsided.ok)
    throw new Error(lopsided.errors[0]!.message)
  return lopsided.car
}

describe('shared data between Easy and Free (AC03)', () => {
  it('a later easy-build addition leaves every earlier piece exactly as it was', () => {
    const before = oddCar()
    const result = applyCommand(before, { type: 'place', defId: 'plate_2x2', pos: [1, 11, 1], yaw: 0, colour: 'blue' }, { random: seeded })
    expect(result.ok).toBe(true)
    if (!result.ok)
      return
    for (const instance of before.instances)
      expect(result.car.instances.find(other => other.id === instance.id)).toEqual(instance)
    expect(result.car.wheelGroups).toEqual(before.wheelGroups)
    expect(result.car.forward).toEqual(before.forward)
  })

  it('mixed wheels and an asymmetric body still compile and keep their roles', () => {
    const car = oddCar()
    const compiled = compileVehicle(car, getDefinition)
    expect(compiled.ok).toBe(true)
    if (!compiled.ok)
      return
    expect(new Set(compiled.vehicle.wheels.map(wheel => wheel.tyre)).size).toBe(2)
  })
})

describe('saving and loading (AC24)', () => {
  it('a car survives a JSON round trip with every part, connection, role, colour and its forward direction', () => {
    const car = withDerivedConnections(oddCar())
    const loaded = CarDocumentSchema.parse(JSON.parse(JSON.stringify(car)))
    expect(loaded).toEqual(car)
    expect(deriveConnections(loaded.instances, getDefinition)).toEqual(loaded.connections)
  })
})

describe('copies and offsets (AC27)', () => {
  it('a duplicated car is a new car with its own ids', () => {
    const car = createStarter('racer', 0, seeded)
    const copy = duplicateCar(car, 5, seeded)
    expect(copy.carId).not.toBe(car.carId)
    expect(copy.revisionId).not.toBe(car.revisionId)
    expect(copy.instances).toEqual(car.instances)
    expect(copy.name).toBe('Racer copy')
  })

  it('duplicating a selection finds a free place and fails nothing', () => {
    const car = createStarter('racer', 0, seeded)
    const brick = car.instances.find(instance => instance.defId === 'brick_2x4')!
    const offset = suggestDuplicateOffset(car, [brick.id], { random: seeded })
    expect(offset).not.toBeNull()
    expect(applyCommand(car, { type: 'duplicate', ids: [brick.id], offset: offset! }, { random: seeded }).ok).toBe(true)
  })

  it('car-relative steps follow the forward direction', () => {
    expect(directionDelta([0, 1], 'left')).toEqual([1, 0, 0])
    expect(directionDelta([1, 0], 'left')).toEqual([0, 0, -1])
    expect(directionDelta([0, -1], 'forward', 2)).toEqual([0, 0, -2])
  })
})

describe('ballast (AC11)', () => {
  function bare() {
    const car = createStarter('racer', 0, seeded)
    const body = car.instances.filter(instance => !['chassis_short', 'axle_beam', 'wheel_road'].includes(instance.defId)).map(instance => instance.id)
    const stripped = applyCommand(car, { type: 'remove', ids: body }, { random: seeded })
    if (!stripped.ok)
      throw new Error('strip failed')
    return stripped.car
  }

  it('adds its mass and pulls the centre of mass towards where it sits', () => {
    const car = bare()
    const base = compileVehicle(car, getDefinition)
    const rear = applyCommand(car, { type: 'place', defId: 'ballast', pos: [2, 5, 0], yaw: 0, colour: 'grey' }, { random: seeded })
    const front = applyCommand(car, { type: 'place', defId: 'ballast', pos: [2, 5, 6], yaw: 0, colour: 'grey' }, { random: seeded })
    if (!(base.ok && front.ok && rear.ok))
      throw new Error('setup failed')
    const a = compileVehicle(front.car, getDefinition)
    const b = compileVehicle(rear.car, getDefinition)
    if (!(a.ok && b.ok))
      throw new Error('compile failed')
    expect(a.vehicle.mass).toBeGreaterThan(base.vehicle.mass + 0.2)
    expect(a.vehicle.mass).toBeCloseTo(b.vehicle.mass, 9)
    // The racer faces +z, so z = 6 is the front. Ballast there pulls the centre of mass forward; at z = 0 it pulls it back.
    expect(a.vehicle.centreOfMass[2]).toBeGreaterThan(base.vehicle.centreOfMass[2])
    expect(b.vehicle.centreOfMass[2]).toBeLessThan(base.vehicle.centreOfMass[2])
  })
})
