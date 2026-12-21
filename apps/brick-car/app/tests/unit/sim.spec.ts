// @vitest-environment node
import { describe, expect, it } from 'vitest'
import { flatWorld, run, starterVehicle } from './helpers'

describe('vehicle simulation on flat ground', () => {
  it('settles on its wheels and stays put', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    const state = run(world, car, 2)
    expect(state.groundedWheels).toBe(4)
    expect(state.speed).toBeLessThan(0.05)
    expect(Math.abs(state.position[2])).toBeLessThan(0.05)
    expect(state.position[1]).toBeGreaterThan(0.1)
  })

  it('accelerates forwards under throttle and goes straight', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    run(world, car, 1)
    const state = run(world, car, 3, { throttle: 1 })
    expect(state.forwardSpeed).toBeGreaterThan(2)
    expect(state.position[2]).toBeGreaterThan(3)
    expect(Math.abs(state.position[0])).toBeLessThan(0.15)
  })

  it('turns left when steered left', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    run(world, car, 1)
    const state = run(world, car, 1.2, { throttle: 0.6, steer: 1 })
    expect(state.position[0]).toBeGreaterThan(0.3)
    expect(state.angularVelocity[1]).toBeGreaterThan(0.5)
  })

  it('brakes to a stop', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    run(world, car, 1)
    run(world, car, 2, { throttle: 1 })
    const state = run(world, car, 0.5, { brake: 1 })
    expect(Math.abs(state.forwardSpeed)).toBeLessThan(0.2)
  })
})

describe('reverse', () => {
  it('only turns braking into reverse once the car has stopped and the brake is held', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'))
    run(world, car, 1)
    const stopped = run(world, car, 0.2, { brake: 1 })
    expect(stopped.reversing).toBe(false)
    const backing = run(world, car, 2.5, { brake: 1 })
    expect(backing.reversing).toBe(true)
    expect(backing.forwardSpeed).toBeLessThan(-0.5)
  })

  it('has no motor or reverse in a gravity-only run', async () => {
    const { world, car } = await flatWorld(starterVehicle('racer'), { motor: false })
    const state = run(world, car, 3, { throttle: 1 })
    expect(Math.abs(state.forwardSpeed)).toBeLessThan(0.1)
    const held = run(world, car, 2, { brake: 1 })
    expect(held.reversing).toBe(false)
  })
})
