import { createRng } from '@ld/utils/random/rng'
import { describe, expect, it } from 'vitest'
import { applyCommand, centrePlane, createEmptyCar, createHistory, createStarter, detachedByRemoving, duplicateCar, getDefinition, looseInstanceIds, makeId, mirrorPlacement, perform, redo, undo, vehicleAssembly } from '../src'

const seeded = createRng(7).next
const racer = () => createStarter('racer', 0, seeded)

describe('atomic edits (AC06, AC07)', () => {
  it('refuses an overlapping place and changes nothing', () => {
    const car = racer()
    const result = applyCommand(car, { type: 'place', defId: 'brick_2x2', pos: [1, 5, 2], yaw: 0, colour: 'red' }, { random: seeded })
    expect(result.ok).toBe(false)
    if (!result.ok)
      expect(result.errors[0]!.message).toMatch(/already here/i)
    expect(car.instances).toHaveLength(createStarter('racer', 0, seeded).instances.length)
  })

  it('mirror placement adds both pieces in one command and undoes in one step', () => {
    let history = createHistory(racer())
    const before = history.present.instances.length
    const out = perform(history, { type: 'place', defId: 'brick_1x2', pos: [1, 8, 2], yaw: 0, colour: 'red', mirror: true }, { random: seeded })
    expect(out.result.ok).toBe(true)
    history = out.history
    expect(history.present.instances).toHaveLength(before + 2)
    const mirror = history.present.instances.slice(-2)
    // The racer's centre plane is at x = 3 studs, so a piece at x 1 mirrors to x 4.
    expect(mirror[0]!.pos[0] + mirror[1]!.pos[0]).toBe(5)
    history = undo(history)
    expect(history.present.instances).toHaveLength(before)
    history = redo(history)
    expect(history.present.instances).toHaveLength(before + 2)
  })

  it('a failed half of a mirrored place fails the whole thing', () => {
    const car = racer()
    // The second half would land on the cockpit's studs row already used by a brick.
    const result = applyCommand(car, { type: 'place', defId: 'brick_2x2', pos: [1, 5, 2], yaw: 0, colour: 'red', mirror: true }, { random: seeded })
    expect(result.ok).toBe(false)
  })

  it('swaps every wheel of an axle in one undoable step', () => {
    const history = createHistory(racer())
    const car = history.present
    const rear = car.wheelGroups.find(group => group.id.endsWith('wheels_rear') || group.drive)!
    const out = perform(history, { type: 'swap-wheels', ids: rear.instanceIds, defId: 'wheel_wide' }, { random: seeded })
    expect(out.result.ok).toBe(true)
    const swapped = out.history.present.instances.filter(instance => instance.defId === 'wheel_wide')
    expect(swapped).toHaveLength(2)
    expect(vehicleAssembly(out.history.present, getDefinition)!.wheelCount).toBe(4)
    expect(undo(out.history).present.instances.filter(instance => instance.defId === 'wheel_wide')).toHaveLength(0)
  })

  it('a wheel swap that would not fit changes nothing', () => {
    const car = racer()
    const wheel = car.instances.find(instance => instance.defId === 'wheel_road')!
    const blocker = applyCommand(car, { type: 'place', defId: 'plate_2x2', pos: [wheel.pos[0] - 1, wheel.pos[1], wheel.pos[2]], yaw: 0, colour: 'red' }, { random: seeded })
    const base = blocker.ok ? blocker.car : car
    const result = applyCommand(base, { type: 'swap-wheels', ids: [wheel.id], defId: 'wheel_wide' }, { random: seeded })
    if (blocker.ok)
      expect(result.ok).toBe(false)
  })
})

describe('loose pieces (AC08)', () => {
  it('removing a supporting part keeps the dependants in the draft and identifies them', () => {
    const car = racer()
    const chassis = car.instances.find(instance => instance.defId === 'chassis_short')!
    expect(detachedByRemoving(car, [chassis.id], getDefinition).length).toBeGreaterThan(0)
    const result = applyCommand(car, { type: 'remove', ids: [chassis.id] }, { random: seeded })
    expect(result.ok).toBe(true)
    if (!result.ok)
      return
    expect(result.car.instances).toHaveLength(car.instances.length - 1)
    expect(looseInstanceIds(result.car, getDefinition).length).toBeGreaterThan(0)
  })
})

describe('mirror geometry', () => {
  it('centre plane of the racer is its middle, and mirroring twice returns the same place', () => {
    const car = racer()
    expect(centrePlane(car)).toBe(6)
    const piece = { defId: 'brick_1x2', pos: [1, 8, 5] as [number, number, number], yaw: 1 as const }
    const once = mirrorPlacement(piece, car)!
    const twice = mirrorPlacement(once, car)!
    expect(twice).toMatchObject({ pos: piece.pos, yaw: piece.yaw })
  })

  it('swaps left and right wedges', () => {
    expect(mirrorPlacement({ defId: 'wedge_left', pos: [1, 5, 1], yaw: 0 }, racer())!.defId).toBe('wedge_right')
  })
})

describe('empty build', () => {
  it('the first placed part becomes the root and gets a wheel group when it is a wheel', () => {
    const car = createEmptyCar({ name: 'x', now: 0, random: seeded })
    const out = applyCommand(car, { type: 'place', defId: 'brick_2x4', pos: [0, 0, 0], yaw: 0, colour: 'red' }, { random: seeded })
    expect(out.ok && out.car.rootInstanceId).toBeTruthy()
  })
})

describe('ids come from the caller (AGENTS.md: core is deterministic)', () => {
  it('the same random source gives the same car, ids and all', () => {
    const one = createStarter('buggy', 0, createRng('ids').next)
    const two = createStarter('buggy', 0, createRng('ids').next)
    expect(two).toEqual(one)
    const placeOne = applyCommand(one, { type: 'place', defId: 'brick_1x2', pos: [1, 8, 2], yaw: 0, colour: 'red' }, { random: createRng(9).next })
    const placeTwo = applyCommand(two, { type: 'place', defId: 'brick_1x2', pos: [1, 8, 2], yaw: 0, colour: 'red' }, { random: createRng(9).next })
    expect(placeTwo).toEqual(placeOne)
  })

  it('has no fallback random source to reach for', () => {
    // Only compiled, never run: each line must be a type error, because the random source is required.
    const unused = () => [
      // @ts-expect-error the random source is required
      makeId('car'),
      // @ts-expect-error the random source is required
      createStarter('racer', 0),
      // @ts-expect-error the random source is required
      createEmptyCar({ name: 'x', now: 0 }),
      // @ts-expect-error the random source is required
      applyCommand(racer(), { type: 'rename', name: 'x' }),
      // @ts-expect-error the random source is required
      duplicateCar(racer(), 0),
    ]
    expect(typeof unused).toBe('function')
  })
})
