// @vitest-environment node
import { applyCommand, createStarter, getChallenge, isEligible } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { execute, policyFor } from './harness'
import { compile, run as drive, flatWorld, starterVehicle } from './helpers'

const seeded = () => 0.5

describe('every challenge can be completed (AC17)', () => {
  const cases = [
    ['kitchen_sprint', 'racer'],
    ['kitchen_acceleration', 'racer'],
    ['kitchen_braking', 'racer'],
    ['kitchen_drift', 'racer'],
    ['kitchen_coast', 'racer'],
    ['garden_mud', 'buggy'],
    ['garden_climb', 'buggy'],
    ['garden_jump', 'racer'],
  ] as const

  it.each(cases)('%s with the %s, by scripted input, finishes with a measured result', async (id, starter) => {
    const definition = getChallenge(id)!
    const { run } = await execute(createStarter(starter, 0, seeded), definition, policyFor(definition), 45, { help: 1 })
    expect(run.status).toBe('finished')
    expect(run.metrics[definition.primary.metric]).toBeDefined()
    expect(isEligible(run)).toBe(true)
  }, 60000)

  it('slide Corner can be slid: Go and Brake together score points, and driving round it on grip scores none', async () => {
    const definition = getChallenge('kitchen_drift')!
    const hotrod = createStarter('hotrod', 0, seeded)
    const slide = await execute(hotrod, definition, policyFor(definition), 15)
    expect(slide.run.metrics.driftScore!).toBeGreaterThan(definition.greatRun)
    const policy = policyFor(definition)
    const grip = await execute(hotrod, definition, (...now) => ({ ...policy(...now), brake: 0 }), 15)
    expect(grip.run.metrics.driftScore ?? 0).toBe(0)
  }, 60000)

  it('the mud shows what tyres are for: the off-road buggy beats the road racer', async () => {
    const definition = getChallenge('garden_mud')!
    const racer = await execute(createStarter('racer', 0, seeded), definition, policyFor(definition), 45)
    const buggy = await execute(createStarter('buggy', 0, seeded), definition, policyFor(definition), 45)
    expect(buggy.run.metrics.time!).toBeLessThan(racer.run.metrics.time!)
  }, 60000)
})

describe('mass slows a powered start (AC12)', () => {
  /** Time to reach 3 m/s from rest on grippy ground, where grip is not what limits the car, only the motor. */
  async function timeTo(car: ReturnType<typeof createStarter>, speed: number) {
    const { world, car: sim } = await flatWorld(compile(car), {}, 'plastic')
    drive(world, sim, 1)
    for (let tick = 1; tick <= 60 * 10; tick++) {
      const state = drive(world, sim, 1 / 60, { throttle: 1 })
      if (state.forwardSpeed >= speed)
        return tick / 60
    }
    return Infinity
  }

  it('the same car with ballast added takes longer to reach the same speed', async () => {
    const base = createStarter('racer', 0, seeded)
    const first = applyCommand(base, { type: 'place', defId: 'ballast', pos: [2, 8, 1], yaw: 0, colour: 'grey' }, { random: seeded })
    expect(first.ok).toBe(true)
    if (!first.ok)
      return
    const second = applyCommand(first.car, { type: 'place', defId: 'ballast', pos: [2, 11, 1], yaw: 0, colour: 'grey' }, { random: seeded })
    expect(second.ok).toBe(true)
    if (!second.ok)
      return
    expect(await timeTo(second.car, 3)).toBeGreaterThan(await timeTo(base, 3) + 0.05)
  })
})

describe('reset (AC20)', () => {
  it('puts the car back on its feet, stopped, with no input or stored force left', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    drive(world, car, 1)
    car.body.setRotation({ x: 0, y: 0, z: 1, w: 0 }, true)
    car.body.setLinvel({ x: 2, y: 3, z: 1 }, true)
    car.body.setAngvel({ x: 4, y: 4, z: 4 }, true)
    drive(world, car, 0.2, { throttle: 1, steer: 1 })
    car.reset({ position: [0, starterVehicle('racer').restHeight + 0.02, 0], yaw: 0 })
    const state = car.snapshot()
    expect(state.upsideDown).toBe(false)
    expect(state.speed).toBeLessThan(1e-6)
    expect(Math.hypot(...state.angularVelocity)).toBeLessThan(1e-6)
    expect(car.command).toEqual({ steer: 0, throttle: 0, brake: 0 })
  })
})
