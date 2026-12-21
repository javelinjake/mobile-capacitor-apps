import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { CAR_SCHEMA_VERSION, createStarter, migrateCar, versionOf } from '../src'

describe('save migration (AC26)', () => {
  const prototypeSave = {
    id: 'car_old',
    name: 'Old racer',
    updatedAt: 5,
    parts: [
      { id: 'a', type: 'chassis_short', at: [1, 3, 0], turns: 0, colour: 'blue' },
      { id: 'b', type: 'brick_2x4', at: [1, 5, 2], turns: 5 },
    ],
  }

  it('a current save passes through unchanged', () => {
    const car = createStarter('racer', 0, createRng(1).next)
    const result = migrateCar(JSON.parse(JSON.stringify(car)))
    expect(result).toMatchObject({ ok: true, migrated: false })
    if (result.ok)
      expect(result.car).toEqual(car)
  })

  it('a foundation-prototype save is rebuilt as a current car, keeping every part', () => {
    expect(versionOf(prototypeSave)).toBe(0)
    const result = migrateCar(prototypeSave)
    expect(result.ok).toBe(true)
    if (!result.ok)
      return
    expect(result.migrated).toBe(true)
    expect(result.car.schemaVersion).toBe(CAR_SCHEMA_VERSION)
    expect(result.car.instances.map(instance => instance.defId)).toEqual(['chassis_short', 'brick_2x4'])
    expect(result.car.instances[1]!.yaw).toBe(1)
    expect(result.car.instances[1]!.colour).toBe('orange')
    expect(result.car.forward).toEqual([0, 1])
  })

  it('a prototype save takes the id it is stored under, so saving it again replaces it instead of adding a second car', () => {
    const { id: _, ...noId } = prototypeSave
    const result = migrateCar(noId, { carId: 'car_kept' })
    expect(result.ok && result.car.carId).toBe('car_kept')
    // Two prototype saves without ids do not end up sharing an id or a revision.
    const other = migrateCar(noId, { carId: 'car_other' })
    expect(other.ok && result.ok && other.car.revisionId !== result.car.revisionId).toBe(true)
    // Where it is stored wins over what the old save says.
    const stored = migrateCar(prototypeSave, { carId: 'car_where' })
    expect(stored.ok && stored.car.carId).toBe('car_where')
  })

  it('a save from a newer version is refused, not damaged', () => {
    expect(migrateCar({ schemaVersion: CAR_SCHEMA_VERSION + 1 })).toEqual({ ok: false, reason: 'newer', version: CAR_SCHEMA_VERSION + 1 })
  })

  it('something that is not a car is unreadable', () => {
    expect(migrateCar('nope')).toMatchObject({ ok: false, reason: 'unreadable' })
    expect(migrateCar({ schemaVersion: 1, carId: 5 })).toMatchObject({ ok: false, reason: 'unreadable' })
  })
})
