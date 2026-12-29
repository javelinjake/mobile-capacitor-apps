// @vitest-environment node
import type { CarDocument, PartInstance } from '@ld/brick-car-core'
import { createEmptyCar, findPlacements, getDefinition, withDerivedConnections } from '@ld/brick-car-core'
import { describe, expect, it } from 'vitest'
import { carGeometries } from '@/lib/engine/part-geometry'
import { compile, DT, flatWorld } from './helpers'

/** A car with about `parts` pieces: a long chassis, two axles with four wheels, and bricks stacked in four towers. */
function bigCar(parts: number): CarDocument {
  const car = createEmptyCar({ name: `${parts} parts`, now: 0, random: () => 0.5 })
  const instances: PartInstance[] = []
  let n = 0
  const add = (defId: string, pos: [number, number, number], yaw: 0 | 1 | 2 | 3 = 0) => {
    instances.push({ id: `p${++n}`, defId, defVersion: 1, pos, yaw, colour: 'orange', config: {} })
  }
  add('chassis_long', [1, 3, 0])
  add('axle_beam', [1, 0, 2])
  add('axle_beam', [1, 0, 9])
  for (const spot of findPlacements(getDefinition('wheel_road')!, instances, getDefinition))
    add('wheel_road', spot.pos, spot.yaw)
  let layer = 0
  while (instances.length < parts) {
    for (const [x, z] of [[1, 0], [3, 0], [1, 4], [3, 4], [1, 8], [3, 8]] as const) {
      if (instances.length < parts)
        add('brick_2x4', [x, 5 + layer * 3, z])
    }
    layer++
  }
  return withDerivedConnections({ ...car, instances, rootInstanceId: 'p1' })
}

describe('big cars (AC30 fixtures; real-device numbers are measured on hardware)', () => {
  it.each([250, 500])('a %i-part car builds its picture and simulates within budget', async (parts) => {
    const car = bigCar(parts)
    expect(car.instances.length).toBeGreaterThanOrEqual(parts)

    let started = performance.now()
    const vehicle = compile(car)
    const compileMs = performance.now() - started

    started = performance.now()
    const geometries = carGeometries(car.instances, getDefinition)
    const geometryMs = performance.now() - started
    const vertices = geometries.reduce((sum, { geometry }) => sum + geometry.getAttribute('position').count, 0)

    const { world, car: sim } = await flatWorld(vehicle)
    sim.command = { steer: 0, throttle: 1, brake: 0 }
    const tick = () => {
      sim.applyForces(DT)
      world.step(DT)
      sim.refreshSnapshot()
    }
    // Warm up first: the first car to run pays for the physics engine's start-up, which is not a per-tick cost. Then
    // the median tick, so one slow tick on a shared CI runner does not decide it.
    for (let i = 0; i < 30; i++)
      tick()
    const ticks: number[] = []
    for (let i = 0; i < 120; i++) {
      started = performance.now()
      tick()
      ticks.push(performance.now() - started)
    }
    const stepMs = ticks.sort((a, b) => a - b)[ticks.length >> 1]

    // Measured on a 2025 Mac (Apple M4, node): 250 parts about 10 ms to draw and 0.3 ms per physics tick; 500 parts 17 ms and 0.1 ms. Real phones are measured on the device.
    expect(vertices).toBeGreaterThan(0)
    expect(compileMs).toBeLessThan(1500)
    expect(geometryMs).toBeLessThan(2500)
    expect(stepMs).toBeLessThan(4)
    expect(Number.isFinite(sim.snapshot().position[1])).toBe(true)
  }, 60000)
})
