import type { PartInstance } from '../src'
import { describe, expect, it } from 'vitest'
import { compileVehicle, createStarter, deriveConnections, findPlacements, getDefinition, PARTS, validatePlacement, vehicleAssembly } from '../src'

function instance(id: string, defId: string, pos: [number, number, number], yaw: 0 | 1 | 2 | 3 = 0): PartInstance {
  return { id, defId, defVersion: 1, pos, yaw, colour: 'red', config: {} }
}

describe('catalogue', () => {
  it('has the 36 shipped parts with unique ids', () => {
    expect(PARTS).toHaveLength(36)
    expect(new Set(PARTS.map(part => part.id)).size).toBe(36)
  })
})

describe('connections', () => {
  it('joins a brick sitting on a plate by studs, and not one floating beside it', () => {
    const plate = instance('a', 'plate_2x4', [0, 0, 0])
    const on = instance('b', 'brick_2x2', [0, 1, 0])
    const beside = instance('c', 'brick_2x2', [5, 1, 0])
    const connections = deriveConnections([plate, on, beside], getDefinition)
    expect(connections.filter(c => c.type === 'stud').every(c => [c.a.instanceId, c.b.instanceId].includes('b'))).toBe(true)
    expect(connections.length).toBe(4)
  })

  it('keeps a turned brick joined to the same plate', () => {
    const plate = instance('a', 'plate_2x4', [0, 0, 0])
    const turned = instance('b', 'brick_2x4', [0, 1, 0], 1)
    expect(deriveConnections([plate, turned], getDefinition).length).toBe(4)
  })
})

describe('placement', () => {
  it('refuses overlapping solids and says what is in the way', () => {
    const base = instance('a', 'brick_2x2', [0, 0, 0])
    const result = validatePlacement(instance('b', 'brick_2x2', [1, 0, 0]), [base], getDefinition)
    expect(result.ok).toBe(false)
    expect(result.errors[0]).toMatchObject({ code: 'overlap', instanceId: 'a' })
  })

  it('reports a piece that touches nothing as loose, but allows it', () => {
    const base = instance('a', 'brick_2x2', [0, 0, 0])
    const result = validatePlacement(instance('b', 'brick_2x2', [10, 0, 0]), [base], getDefinition)
    expect(result).toMatchObject({ ok: true, loose: true })
  })

  it('offers the studs on top of a brick as places for another brick', () => {
    const base = instance('a', 'brick_2x2', [0, 0, 0])
    const spots = findPlacements(getDefinition('brick_2x2')!, [base], getDefinition, [0])
    expect(spots.some(spot => spot.pos[1] === 3 && spot.pos[0] === 0 && spot.pos[2] === 0)).toBe(true)
    expect(spots.every(spot => validatePlacement(instance('n', 'brick_2x2', spot.pos, spot.yaw), [base], getDefinition).ok)).toBe(true)
  })

  it('puts a wheel on each socket of an axle beam, facing outwards', () => {
    const beam = instance('beam', 'axle_beam', [0, 0, 0])
    const spots = findPlacements(getDefinition('wheel_road')!, [beam], getDefinition)
    expect(spots).toHaveLength(2)
    expect(spots.map(spot => spot.pos[0]).sort((a, b) => a - b)).toEqual([-1, 4])
    expect(spots.map(spot => spot.yaw).sort()).toEqual([0, 2])
  })
})

describe('starters', () => {
  it.each(['racer', 'buggy'] as const)('%s is one connected car with four wheels', (id) => {
    const car = createStarter(id, 0, () => 0.5)
    const assembly = vehicleAssembly(car, getDefinition)!
    expect(assembly.instanceIds).toHaveLength(car.instances.length)
    expect(assembly.wheelCount).toBe(4)
    expect(car.wheelGroups).toHaveLength(2)
  })

  it('compiles with no blocking problem and sensible numbers', () => {
    const result = compileVehicle(createStarter('racer', 0, () => 0.5), getDefinition)
    expect(result.ok).toBe(true)
    if (!result.ok)
      return
    expect(result.vehicle.mass).toBeGreaterThan(0.5)
    expect(result.vehicle.mass).toBeLessThan(3)
    expect(result.vehicle.wheels.filter(wheel => wheel.steer)).toHaveLength(2)
    expect(result.vehicle.wheels.filter(wheel => wheel.drive)).toHaveLength(2)
    expect(result.warnings.map(w => w.code)).not.toContain('rubbing')
    expect(result.vehicle.groundClearance).toBeGreaterThan(0)
  })
})
