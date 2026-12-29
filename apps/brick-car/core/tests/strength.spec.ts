import type { CarDocument, PartInstance } from '../src'
import { describe, expect, it } from 'vitest'
import { breakCar, createEmptyCar, createStarter, getDefinition, headOn, jointLoads, STARTERS, strengthReport } from '../src'

type Row = [string, [number, number, number], (0 | 1 | 2 | 3)?]

function car(rows: Row[]): CarDocument {
  const instances: PartInstance[] = rows.map(([defId, pos, yaw], index) => ({ id: `p${index}`, defId, defVersion: 1, pos, yaw: yaw ?? 0, colour: 'red', config: {} }))
  return { ...createEmptyCar({ name: 'test', now: 0, random: () => 0.5 }), instances, rootInstanceId: 'p0' }
}

const RUNNING: Row[] = [
  ['chassis_short', [1, 3, 0]],
  ['axle_beam', [1, 0, 1]],
  ['axle_beam', [1, 0, 6]],
  ['wheel_road', [5, 1, 1]],
  ['wheel_road', [0, 1, 1], 2],
  ['wheel_road', [5, 1, 6]],
  ['wheel_road', [0, 1, 6], 2],
]
/** A heavy block at the top of a stack one stud wide. */
const tower = car([...RUNNING, ['brick_1x1', [2, 5, 4]], ['brick_1x1', [2, 8, 4]], ['brick_1x1', [2, 11, 4]], ['ballast', [2, 14, 3]]])
/** Long bricks tied together by one big plate. */
const tank = car([...RUNNING, ['brick_2x8', [1, 5, 0]], ['brick_2x8', [3, 5, 0]], ['plate_4x8', [1, 8, 0]]])

const crash = (speed: number) => ({ point: [0.3, 0.2, 0] as const, change: [0, 0, speed] as const })
const names = (from: CarDocument, ids: readonly string[]) => ids.map(id => from.instances.find(instance => instance.id === id)!.defId)

describe('what breaks in a crash', () => {
  it('leaves any car whole in a gentle knock', () => {
    for (const { id } of STARTERS) {
      const whole = createStarter(id, 0, () => 0.5)
      expect(breakCar(whole.instances, crash(1.5), getDefinition).clumps).toEqual([])
    }
    expect(breakCar(tower.instances, crash(1.5), getDefinition).clumps).toEqual([])
  })

  it('knocks the top off a thin tower and leaves a tied-together car whole in the same crash', () => {
    const broken = breakCar(tower.instances, crash(5), getDefinition)
    expect(broken.clumps.length).toBeGreaterThan(0)
    expect(names(tower, broken.clumps.flat())).toContain('ballast')
    expect(names(tower, broken.kept)).toContain('chassis_short')
    expect(breakCar(tank.instances, crash(5), getDefinition).clumps).toEqual([])
  })

  it('counts the height of the whole stack, not of each brick in it', () => {
    const stack = (levels: number) => car([...RUNNING, ...Array.from({ length: levels }, (_, level): Row => ['brick_1x1', [2, 5 + level * 3, 4]])])
    const speeds = [1, 2, 4, 6].map(levels => strengthReport(stack(levels), getDefinition).holdsTo)
    expect([...speeds].sort((a, b) => b - a)).toEqual(speeds)
    // Twice the bricks is twice the weight, and further up: much worse than half as strong.
    const worst = (levels: number) => Math.max(...jointLoads(stack(levels).instances, crash(5), getDefinition).filter(load => names(stack(levels), [load.instanceId])[0] === 'brick_1x1').map(load => load.stress))
    expect(worst(4)).toBeGreaterThan(worst(2) * 2.5)
  })

  it('what is left to drive is never a wheel by itself, however hard the crash', () => {
    for (const { id } of STARTERS) {
      const whole = createStarter(id, 0, () => 0.5)
      const { kept } = breakCar(whole.instances, crash(200), getDefinition)
      expect(names(whole, kept).some(name => !name.startsWith('wheel')), id).toBe(true)
    }
  })

  it('never loses or doubles a piece', () => {
    for (const speed of [2, 4, 6, 8, 10]) {
      for (const { id } of STARTERS) {
        const whole = createStarter(id, 0, () => 0.5)
        const result = breakCar(whole.instances, crash(speed), getDefinition)
        expect([...result.kept, ...result.clumps.flat()].sort()).toEqual(whole.instances.map(instance => instance.id).sort())
      }
    }
  })

  it('breaks the same way every time, whatever order the pieces were added in', () => {
    const whole = createStarter('monster', 0, () => 0.5)
    const a = breakCar(whole.instances, crash(7), getDefinition)
    const b = breakCar([...whole.instances].reverse(), crash(7), getDefinition)
    expect([...a.kept].sort()).toEqual([...b.kept].sort())
    expect(a.clumps.map(clump => clump.join()).sort()).toEqual(b.clumps.map(clump => clump.join()).sort())
  })

  it('asks more of every joint the harder the hit', () => {
    const slow = jointLoads(tower.instances, crash(3), getDefinition)
    const fast = jointLoads(tower.instances, crash(6), getDefinition)
    slow.forEach((load, index) => expect(fast[index]!.stress).toBeCloseTo(load.stress * 2, 6))
  })

  it('copes with one piece, and with none', () => {
    expect(breakCar([], crash(9), getDefinition)).toEqual({ kept: [], clumps: [] })
    expect(breakCar(tank.instances.slice(0, 1), crash(9), getDefinition).clumps).toEqual([])
  })
})

describe('the strength check in the builder', () => {
  it('scores a tied-together car above a thin tower, and points at the weak piece', () => {
    const weak = strengthReport(tower, getDefinition)
    const strong = strengthReport(tank, getDefinition)
    expect(strong.holdsTo).toBeGreaterThan(weak.holdsTo)
    expect(strong.stars).toBe(5)
    expect(weak.stars).toBeLessThanOrEqual(2)
    expect(weak.weakest.length).toBeGreaterThan(0)
  })

  it.each(STARTERS.map(starter => starter.id))('agrees with the crash for the %s: whole just below the speed it gives, broken just above', (id) => {
    const whole = createStarter(id, 0, () => 0.5)
    const { holdsTo, weakest } = strengthReport(whole, getDefinition)
    expect(holdsTo).toBeGreaterThan(1.6)
    const at = (speed: number) => breakCar(whole.instances, headOn(whole.instances, whole.forward, speed, getDefinition)!, getDefinition).clumps
    expect(at(holdsTo * 0.98)).toEqual([])
    if (weakest.length > 0)
      expect(at(holdsTo * 1.1).length).toBeGreaterThan(0)
  })

  it('has nothing to say about an empty car', () => {
    expect(strengthReport(car([]), getDefinition)).toEqual({ holdsTo: 0, weakest: [], stars: 0 })
  })
})
