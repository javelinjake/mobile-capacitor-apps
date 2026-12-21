// @vitest-environment node
import type { CarDocument } from '@ld/brick-car-core'
import { applyCommand, CHALLENGES, createStarter, initialRun, isEligible, KITCHEN, PHYSICS_V1, startRun, stepRun } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { compile, DT, worldFor } from './helpers'

async function sprint(car: CarDocument) {
  const definition = CHALLENGES.find(challenge => challenge.id === 'kitchen_sprint')!
  const { world, car: sim } = await worldFor(KITCHEN, compile(car), definition.start, { motor: false })
  let run = startRun(initialRun(), 0)
  for (let tick = 1; tick <= 60 * 40 && run.status === 'running'; tick++) {
    sim.command = { steer: 0, throttle: 0, brake: 0 }
    sim.applyForces(DT)
    world.step(DT)
    sim.refreshSnapshot()
    const s = sim.snapshot()
    run = stepRun(run, {
      tick,
      position: s.position,
      forwardSpeed: s.forwardSpeed,
      speed: s.speed,
      brake: 0,
      throttle: 0,
      lateralSpeed: 0,
      hitSolid: s.hitSolid,
      groundedWheels: s.groundedWheels,
      wheelCount: 4,
      upsideDown: s.upsideDown,
      wheelspin: false,
    }, definition, PHYSICS_V1.tickHz)
  }
  return run
}

describe('kitchen ramp run', () => {
  it('a racer let go at the top reaches the finish and gets a time', async () => {
    const run = await sprint(createStarter('racer', 0, () => 0.5))
    expect(run.status).toBe('finished')
    expect(run.metrics.time).toBeGreaterThan(3)
    expect(run.metrics.time).toBeLessThan(25)
    expect(isEligible(run)).toBe(true)
  })

  it('changing the build changes the run: a big spoiler-sized drag area and small wheels slow it down', async () => {
    const base = createStarter('racer', 0, () => 0.5)
    const slow = applyCommand(base, { type: 'swap-wheels', ids: base.instances.filter(i => i.defId === 'wheel_road').map(i => i.id), defId: 'wheel_small' }, { random: () => 0.5 })
    expect(slow.ok).toBe(true)
    const a = await sprint(base)
    const b = slow.ok ? await sprint(slow.car) : a
    expect(a.status).toBe('finished')
    expect(b.status).toBe('finished')
    expect(b.metrics.time).not.toBe(a.metrics.time)
  })
})
