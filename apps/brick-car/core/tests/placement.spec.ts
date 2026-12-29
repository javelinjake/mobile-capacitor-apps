import type { PartInstance } from '../src'
import { describe, expect, it } from 'vitest'
import { CATEGORIES, cellsOfBox, compileVehicle, contactPoint, createStarter, deriveConnections, findPlacements, getDefinition, mirrorSpot, nearestPlacement, nudgePlacement, PARTS, placementSides, QUICK_PICKS, STARTERS, validatePlacement, vehicleAssembly } from '../src'

function instance(id: string, defId: string, pos: [number, number, number], yaw: 0 | 1 | 2 | 3 = 0): PartInstance {
  return { id, defId, defVersion: 1, pos, yaw, colour: 'red', config: {} }
}

describe('catalogue', () => {
  it('has a wide choice of parts, each with its own id', () => {
    expect(PARTS.length).toBeGreaterThanOrEqual(120)
    expect(new Set(PARTS.map(part => part.id)).size).toBe(PARTS.length)
  })

  it('puts every part in a tab, and every quick pick is a real part', () => {
    const tabs = new Set(CATEGORIES.map(category => category.id))
    expect(PARTS.filter(part => !tabs.has(part.category)).map(part => part.id)).toEqual([])
    expect(QUICK_PICKS.filter(id => !getDefinition(id))).toEqual([])
  })

  it('still has every part a saved car could be using', () => {
    const shipped = ['brick_1x1', 'brick_1x2', 'brick_1x3', 'brick_1x4', 'brick_2x2', 'brick_2x3', 'brick_2x4', 'brick_2x6', 'plate_1x2', 'plate_1x4', 'plate_2x2', 'plate_2x4', 'plate_2x6', 'plate_4x6', 'beam_1x4', 'beam_1x6', 'beam_1x8', 'beam_1x12', 'slope_short', 'slope_long', 'wedge_left', 'wedge_right', 'curve_short', 'curve_long', 'chassis_short', 'chassis_long', 'wheel_mount', 'axle_beam', 'wheel_small', 'wheel_road', 'wheel_wide', 'wheel_offroad', 'spoiler', 'bumper', 'cockpit', 'ballast']
    expect(shipped.filter(id => !getDefinition(id))).toEqual([])
  })

  it.each(PARTS.map(part => [part.id, part] as const))('%s keeps its solids, studs and sockets inside its own size', (_id, part) => {
    const [w, h, d] = part.size
    for (const solid of part.solids) {
      expect(solid.min.every(value => value >= 0)).toBe(true)
      expect(solid.min[0] + solid.size[0] <= w && solid.min[1] + solid.size[1] <= h && solid.min[2] + solid.size[2] <= d).toBe(true)
    }
    const filled = new Set(part.solids.flatMap(solid => [...cellsOfBox(solid)].map(cell => cell.join(','))))
    // A stud needs something under it and a socket something above it, or the piece would hold on by thin air.
    expect(part.studs.filter(([x, z]) => !filled.has([x, h - 1, z].join(',')))).toEqual([])
    expect(part.sockets.filter(([x, z]) => !filled.has([x, 0, z].join(',')))).toEqual([])
    expect(part.mass).toBeGreaterThan(0)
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

describe('snapping to the spot a finger means', () => {
  const base = instance('a', 'plate_4x6', [0, 0, 0])
  const brick = getDefinition('brick_2x2')!
  const onTop = findPlacements(brick, [base], getDefinition, [0]).filter(spot => spot.side === 'top')

  it('says how each spot holds on', () => {
    const spots = findPlacements(brick, [base], getDefinition, [0])
    expect(spots.filter(spot => spot.pos[1] === 1).every(spot => spot.side === 'top')).toBe(true)
    expect(spots.filter(spot => spot.pos[1] === -3).every(spot => spot.side === 'under')).toBe(true)
    expect(findPlacements(getDefinition('wheel_road')!, [instance('b', 'axle_beam', [0, 0, 0])], getDefinition).every(spot => spot.side === 'axle')).toBe(true)
  })

  it('takes the spot whose middle is under the finger', () => {
    const index = nearestPlacement(brick, onTop, [3, 1, 5])
    expect(onTop[index]!.pos).toEqual([2, 1, 4])
    expect(contactPoint(brick, onTop[index]!)).toEqual([3, 1, 5])
  })

  it('clings to the spot it shows until another is clearly nearer', () => {
    const shown = onTop.findIndex(spot => spot.pos[0] === 1 && spot.pos[2] === 2)
    // Just past half way to the next spot: it stays. Well past: it moves.
    expect(nearestPlacement(brick, onTop, [2.55, 1, 3], shown)).toBe(shown)
    expect(nearestPlacement(brick, onTop, [2.9, 1, 3], shown)).not.toBe(shown)
  })

  it('reads the height of the finger, so a low step is not mistaken for the roof above it', () => {
    const car = [base, instance('b', 'brick_2x2', [0, 1, 0])]
    const spots = findPlacements(brick, car, getDefinition, [0]).filter(spot => spot.side === 'top')
    expect(spots[nearestPlacement(brick, spots, [1.4, 4, 1])]!.pos[1]).toBe(4)
    expect(spots[nearestPlacement(brick, spots, [2.6, 1, 1])]!.pos[1]).toBe(1)
  })

  it('steps one stud at a time with the arrows, and stays put at the edge', () => {
    const start = onTop.findIndex(spot => spot.pos[0] === 1 && spot.pos[2] === 2)
    expect(onTop[nudgePlacement(brick, onTop, start, [1, 0])]!.pos).toEqual([2, 1, 2])
    expect(onTop[nudgePlacement(brick, onTop, start, [0, -1])]!.pos).toEqual([1, 1, 1])
    let at = start
    for (let i = 0; i < 40; i++)
      at = nudgePlacement(brick, onTop, at, [-1, 0])
    expect(nudgePlacement(brick, onTop, at, [-1, 0])).toBe(at)
    expect(nudgePlacement(brick, onTop, -1, [1, 0])).toBe(-1)
  })

  it('finds the matching spot on the other side, or none for a piece across the middle', () => {
    const car = createStarter('racer', 0, () => 0.5)
    const small = getDefinition('brick_1x1')!
    const spots = findPlacements(small, car.instances, getDefinition, [0]).filter(spot => spot.side === 'top')
    const paired = spots.flatMap(spot => mirrorSpot(car, 'brick_1x1', spot) ?? [])
    expect(paired.length).toBeGreaterThan(0)
    const middle = spots.find(spot => mirrorSpot(car, 'brick_1x1', spot) === null)
    for (const spot of paired)
      expect(validatePlacement(instance('n', 'brick_1x1', spot.pos, spot.yaw), car.instances, getDefinition).ok).toBe(true)
    // Every spot either has a free partner or is reported as having none; it never offers one that overlaps.
    expect(middle === undefined || mirrorSpot(car, 'brick_1x1', middle) === null).toBe(true)
  })

  it('has nothing to show when there are no spots', () => {
    expect(nearestPlacement(brick, [], [0, 0, 0])).toBe(-1)
  })

  it('offers an axle under the car first, a brick on top first, and a wheel only on its axle', () => {
    const car = createStarter('racer', 0, () => 0.5)
    const sides = (id: string) => placementSides(getDefinition(id)!, findPlacements(getDefinition(id)!, car.instances, getDefinition))
    expect(sides('brick_2x2')).toEqual({ first: 'top', both: true })
    expect(sides('axle_beam').first).toBe('under')
    const bare = findPlacements(getDefinition('wheel_road')!, [instance('b', 'axle_beam', [0, 0, 0])], getDefinition)
    expect(placementSides(getDefinition('wheel_road')!, bare)).toEqual({ first: 'axle', both: false })
  })
})

describe('starters', () => {
  it.each(STARTERS.map(starter => starter.id))('%s fits together with nothing overlapping, and can drive', (id) => {
    const car = createStarter(id, 0, () => 0.5)
    car.instances.forEach((piece, index) => {
      expect(validatePlacement(piece, car.instances.slice(0, index), getDefinition).errors).toEqual([])
    })
    const compiled = compileVehicle(car, getDefinition)
    expect(compiled.ok).toBe(true)
    expect(compiled.warnings.map(warning => warning.code)).toEqual([])
  })

  it.each(STARTERS.map(starter => starter.id))('%s is one connected car with four wheels', (id) => {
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
