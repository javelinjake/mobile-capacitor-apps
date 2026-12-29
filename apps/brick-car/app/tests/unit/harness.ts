import type { CarDocument, ChallengeDefinition, RunState } from '@ld/brick-car-core'
import type { DriveCommand, VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { driveRival, ENVIRONMENT_DEFINITIONS, initialRun, nearestOnCourse, startRun, traceCourse } from '@ld/brick-car-core'
import { DriveWorld } from '@/lib/sim/drive-world'
import { loadRapier } from '@/lib/sim/rapier'
import { compile } from './helpers'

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
  const world = new DriveWorld(await loadRapier(), ENVIRONMENT_DEFINITIONS[definition.environmentId], car, compile(car), definition.start, { motor: definition.power === 'powered', steeringHelp: tuning.help !== 0 }, definition)
  let run = startRun(initialRun(), 0)
  world.startRivals(0)
  const trace: Array<{ t: number, x: number, y: number, z: number, v: number }> = []
  const breaks: Array<{ t: number, strength: number, lost: number }> = []
  world.player.onBreak = ({ strength, clumps }) => breaks.push({ t: world.tickCount / 60, strength, lost: clumps.flat().length })
  for (let tick = 1; tick <= seconds * 60 && run.status === 'running'; tick++) {
    world.step({ steer: 0, throttle: 0, brake: 0, ...policy(world.player.snapshot(), run, tick) }, true)
    run = world.advanceRun(run, tick)
    const s = world.player.snapshot()
    if (tick % 30 === 0)
      trace.push({ t: tick / 60, x: s.position[0], y: s.position[1], z: s.position[2], v: s.forwardSpeed })
  }
  const rivals = world.rivals.map(({ starter, run: other, rig }) => ({ starter, status: other.status, time: other.metrics.time, gates: other.nextCheckpoint, kept: rig.kept }))
  world.dispose()
  return { run, trace, breaks, rivals }
}

/** The policy that plays each challenge sensibly: used to calibrate thresholds and to prove every route can be completed. */
export function policyFor(definition: ChallengeDefinition, tuning: Record<string, number> = {}): Policy {
  const start = definition.start.ground[0]
  const lane = holdLane(start)
  if (definition.race?.course) {
    // Drives the way a rival does, a little quicker: enough to prove the race can be finished, and won.
    const course = traceCourse(definition.race.course)
    let nearest: number | null = null
    return (s) => {
      nearest = nearestOnCourse(course, s.position[0], s.position[2], nearest)
      return driveRival({ pace: tuning.pace ?? 7, corner: tuning.corner ?? 9, line: 0 }, { x: s.position[0], z: s.position[2], yaw: yawOf(s), speed: s.speed }, course, nearest)
    }
  }
  switch (definition.id) {
    case 'kitchen_sprint':
    case 'garage_crash':
    case 'garage_drop':
      return () => ({})
    case 'lounge_roll':
    case 'street_derby':
    case 'street_ski':
      return s => ({ steer: lane(s) })
    case 'kitchen_acceleration':
      return s => ({ throttle: 1, steer: lane(s) })
    case 'kitchen_braking':
      return (s, run) => run.scratch.entered === 1 ? { brake: 1, steer: lane(s) } : { throttle: s.forwardSpeed < definition.params.targetEntrySpeed! ? 1 : 0, steer: lane(s) }
    case 'kitchen_coast':
      return (s, run) => run.scratch.cut === 1 ? { steer: lane(s) } : { throttle: s.forwardSpeed < definition.params.targetEntrySpeed! ? 1 : 0, steer: lane(s) }
    case 'kitchen_drift':
      return (s) => {
        const turnAt = tuning.turnAt ?? 6.5
        if (s.position[2] < turnAt)
          return { throttle: s.forwardSpeed < (tuning.approach ?? 5) ? 1 : 0.4, steer: lane(s) }
        // Both pedals together make it slide. Then steer to stay on a circle round the middle of the corner.
        const { centreX, centreZ } = definition.params
        const radius = Math.hypot(s.position[0] - centreX!, s.position[2] - centreZ!)
        return { throttle: 1, brake: 1, steer: clamp((tuning.cornerSteer ?? 0.8) + (tuning.gain ?? 0.5) * (radius - (tuning.radius ?? 6)), -1, 1) }
      }
    case 'garden_jump':
      // Power up the plank, then let off at the lip so the car does not pitch over in the air.
      return s => ({ throttle: s.position[2] < -3 ? 1 : 0, steer: lane(s) })
    default:
      return s => ({ throttle: 1, steer: lane(s) })
  }
}
