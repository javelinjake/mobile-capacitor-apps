import type { CarDocument, CompiledVehicle, EnvironmentDefinition } from '@ld/brick-car-core'
import type { DriveCommand, VehicleOptions } from '@/lib/sim/vehicle-sim'
import { compileVehicle, createStarter, getDefinition, PHYSICS_V1 } from '@ld/brick-car-core'
import { loadRapier } from '@/lib/sim/rapier'
import { VehicleSim } from '@/lib/sim/vehicle-sim'
import { SimWorld } from '@/lib/sim/world'

export const DT = 1 / PHYSICS_V1.tickHz

export function compile(car: CarDocument): CompiledVehicle {
  const result = compileVehicle(car, getDefinition)
  if (!result.ok)
    throw new Error(result.problems.map(problem => problem.message).join('; '))
  return result.vehicle
}

export const starterVehicle = (id: 'racer' | 'buggy') => compile(createStarter(id, 0, () => 0.5))

/** A flat world of one surface, with a car dropped on it. */
export async function flatWorld(vehicle: CompiledVehicle, options: Partial<VehicleOptions> = {}, surface: 'plastic' | 'tile' | 'grass' | 'mud' | 'plank' = 'plastic') {
  const rapier = await loadRapier()
  const world = new SimWorld(rapier, PHYSICS_V1)
  world.addStaticBox({ id: 'floor', centre: [0, -0.5, 0], half: [200, 0.5, 200], surface })
  const car = new VehicleSim(world, vehicle, PHYSICS_V1, { position: [0, vehicle.restHeight + 0.02, 0], yaw: 0 }, { steeringHelp: false, motor: true, ...options })
  return { world, car }
}

export function run(world: SimWorld, car: VehicleSim, seconds: number, command: Partial<DriveCommand> = {}) {
  car.command = { steer: 0, throttle: 0, brake: 0, ...command }
  const steps = Math.round(seconds / DT)
  for (let i = 0; i < steps; i++) {
    car.applyForces(DT)
    world.step(DT)
    car.refreshSnapshot()
  }
  return car.snapshot()
}

/** A world built from an environment definition, with a car placed at a start. */
export async function worldFor(environment: EnvironmentDefinition, vehicle: CompiledVehicle, start: { ground: readonly [number, number, number], yaw: number, pitch?: number }, options: Partial<VehicleOptions> = {}) {
  const rapier = await loadRapier()
  const world = new SimWorld(rapier, PHYSICS_V1)
  for (const box of environment.boxes)
    world.addStaticBox(box)
  const pitch = start.pitch ?? 0
  const lift = vehicle.restHeight + 0.02
  const car = new VehicleSim(
    world,
    vehicle,
    PHYSICS_V1,
    { position: [start.ground[0], start.ground[1] + Math.cos(pitch) * lift, start.ground[2] - Math.sin(pitch) * lift], yaw: start.yaw, pitch },
    { steeringHelp: false, motor: true, ...options },
  )
  return { world, car }
}
