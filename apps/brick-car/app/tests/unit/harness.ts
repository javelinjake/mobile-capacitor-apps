import type { CarDocument, ChallengeDefinition, RunState } from '@ld/brick-car-core'
import type { DriveCommand, VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { ENVIRONMENT_DEFINITIONS, initialRun, isWheelspin, PHYSICS_V1, startRun, stepRun } from '@ld/brick-car-core'
import { compile, DT, worldFor } from './helpers'

/**
 * Scripted input for calibrating and regression-testing the challenges. It exists only in the test harness: nothing
 * like it ships in the game, where every input comes from the player.
 */
export type Policy = (snapshot: VehicleSnapshot, run: RunState, tick: number) => Partial<DriveCommand>

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
function yawOf(snapshot: VehicleSnapshot) {
  const [x, y, z, w] = snapshot.rotation
  return Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x))
}

/** Hold a lane: steer back towards its centre and keep the car pointing along it. */
export function holdLane(laneX: number) {
  return (snapshot: VehicleSnapshot) =>
    clamp(1.5 * (laneX - snapshot.position[0]) - 1.2 * yawOf(snapshot), -1, 1)
}

export async function execute(car: CarDocument, definition: ChallengeDefinition, policy: Policy, seconds = 60, tuning: Record<string, number> = {}) {
  const vehicle = compile(car)
  const environment = ENVIRONMENT_DEFINITIONS[definition.environmentId]
  const { world, car: sim } = await worldFor(environment, vehicle, definition.start, { motor: definition.power === 'powered', steeringHelp: tuning.help !== 0 })
  let run = startRun(initialRun(), 0)
  const trace: Array<{ t: number, x: number, z: number, v: number }> = []
  for (let tick = 1; tick <= seconds * 60 && run.status === 'running'; tick++) {
    const wanted = policy(sim.snapshot(), run, tick)
    sim.command = { steer: 0, throttle: 0, brake: 0, ...wanted }
    if (run.scratch.cut === 1)
      sim.setOptions({ motor: false })
    sim.applyForces(DT)
    world.step(DT)
    sim.refreshSnapshot()
    const s = sim.snapshot()
    run = stepRun(run, {
      tick,
      position: s.position,
      forwardSpeed: s.forwardSpeed,
      speed: s.speed,
      brake: s.command.brake,
      throttle: s.command.throttle,
      lateralSpeed: s.lateralSpeed,
      hitSolid: s.hitSolid,
      groundedWheels: s.groundedWheels,
      wheelCount: vehicle.wheels.length,
      upsideDown: s.upsideDown,
      wheelspin: isWheelspin(PHYSICS_V1, s.wheels.some(w => w.sliding), s.speed),
    }, definition, PHYSICS_V1.tickHz)
    if (tick % 30 === 0)
      trace.push({ t: tick / 60, x: s.position[0], z: s.position[2], v: s.forwardSpeed })
  }
  return { run, trace }
}

/** The policy that plays each challenge sensibly: used to calibrate thresholds and to prove every route can be completed. */
export function policyFor(definition: ChallengeDefinition, tuning: Record<string, number> = {}): Policy {
  const start = definition.start.ground[0]
  const lane = holdLane(start)
  switch (definition.id) {
    case 'kitchen_sprint':
      return () => ({})
    case 'kitchen_acceleration':
      return s => ({ throttle: 1, steer: lane(s) })
    case 'kitchen_braking':
      return (s, run) => run.scratch.entered === 1 ? { brake: 1, steer: lane(s) } : { throttle: s.forwardSpeed < definition.params.targetEntrySpeed! ? 1 : 0, steer: lane(s) }
    case 'kitchen_coast':
      return (s, run) => run.scratch.cut === 1 ? { steer: lane(s) } : { throttle: s.forwardSpeed < definition.params.targetEntrySpeed! ? 1 : 0, steer: lane(s) }
    case 'kitchen_drift':
      return (s) => {
        const turnAt = tuning.turnAt ?? 8
        if (s.position[2] < turnAt)
          return { throttle: s.forwardSpeed < (tuning.approach ?? 6) ? 1 : 0.4, steer: lane(s) }
        // Hold a slide: aim for a target slip angle by steering into the corner or counter-steering out of it.
        const beta = -Math.atan2(s.lateralSpeed, Math.max(Math.abs(s.forwardSpeed), 0.3))
        const wanted = tuning.slip ?? 0.4
        return { throttle: tuning.cornerThrottle ?? 1, steer: clamp((tuning.cornerSteer ?? 0.7) - (tuning.gain ?? 0) * (beta - wanted), -1, 1) }
      }
    case 'garden_jump':
      // Power up the plank, then let off at the lip so the car does not pitch over in the air.
      return s => ({ throttle: s.position[2] < -3 ? 1 : 0, steer: lane(s) })
    default:
      return s => ({ throttle: 1, steer: lane(s) })
  }
}
