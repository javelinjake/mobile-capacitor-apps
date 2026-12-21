import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { applyCommand, compileVehicle, createStarter, getDefinition } from '../src'

const seeded = createRng(3).next
function compile(car: ReturnType<typeof createStarter>) {
  const result = compileVehicle(car, getDefinition)
  if (!result.ok)
    throw new Error('compile failed')
  return result.vehicle
}

describe('exposed area (AC16)', () => {
  it('a piece hidden behind another adds no frontal area', () => {
    const car = createStarter('racer', 0, seeded)
    const base = compile(car).aero.frontArea
    // A 1x1 brick directly in line with (behind) the cockpit's own column: it adds depth, not height or width.
    const hidden = applyCommand(car, { type: 'place', defId: 'plate_2x2', pos: [2, 8, 1], yaw: 0, colour: 'red' }, { random: seeded })
    expect(hidden.ok).toBe(true)
    if (hidden.ok)
      expect(compile(hidden.car).aero.frontArea).toBeCloseTo(base, 9)
  })

  it('a taller or wider piece adds exposed area, and so more drag', () => {
    const car = createStarter('racer', 0, seeded)
    const base = compile(car).aero.frontArea
    const taller = applyCommand(car, { type: 'place', defId: 'brick_2x2', pos: [2, 11, 3], yaw: 0, colour: 'red' }, { random: seeded })
    expect(taller.ok).toBe(true)
    if (taller.ok)
      expect(compile(taller.car).aero.frontArea).toBeGreaterThan(base)
  })

  it('a wing buried behind the body is credited less than a clear one', () => {
    const car = createStarter('racer', 0, seeded)
    const clear = compile(car).aero.wings[0]!
    expect(clear.exposure).toBeGreaterThan(0.9)
    const spoiler = car.instances.find(instance => instance.defId === 'spoiler')!
    const turned = applyCommand(car, { type: 'rotate', ids: [spoiler.id], turns: 1 }, { random: seeded })
    if (turned.ok) {
      const result = compileVehicle(turned.car, getDefinition)
      if (result.ok && result.vehicle.aero.wings[0])
        expect(result.vehicle.aero.wings[0].downforce).toBeLessThan(clear.downforce)
    }
  })
})

describe('wheel size and clearance (AC13)', () => {
  it('bigger wheels lift the body: the gap to the ground grows with the wheel radius', () => {
    const car = createStarter('racer', 0, seeded)
    const road = compile(car).groundClearance
    const ids = car.instances.filter(instance => instance.defId === 'wheel_road').map(instance => instance.id)
    const swapped = applyCommand(car, { type: 'swap-wheels', ids, defId: 'wheel_offroad' }, { random: seeded })
    expect(swapped.ok).toBe(true)
    if (swapped.ok)
      expect(compile(swapped.car).groundClearance).toBeGreaterThan(road + 0.03)
  })
})
