import type { CarDocument, ChallengeDefinition, CompiledVehicle, CoursePoint, EnvironmentDefinition, RivalSpec, RunState, StarterId, TickSample, Vec3 } from '@ld/brick-car-core'
import type { RigState } from './car-rig'
import type { Rapier } from './rapier'
import type { DriveCommand, Pose, VehicleOptions } from './vehicle-sim'
import type { BodyPose } from './world'
import { compileVehicle, createStarter, driveRival, getDefinition, holdLane, initialRun, isWheelspin, nearestOnCourse, PHYSICS_V1, startRun, stepRun, traceCourse } from '@ld/brick-car-core'
import { CarRig } from './car-rig'
import { SimWorld } from './world'

export interface SpawnPoint {
  ground: Vec3
  yaw: number
  pitch?: number
}

/** Where everything that moves is at one moment: all that is needed to draw it, or to record it. */
export interface WorldFrame {
  /** The player's car, then the rivals. */
  cars: RigState[]
  loose: BodyPose[]
}

export interface Rival {
  starter: StarterId
  car: CarDocument
  spec: RivalSpec
  rig: CarRig
  run: RunState
  nearest: number | null
  /** Seconds it has been going nowhere. */
  stuck: number
}

const DT = 1 / PHYSICS_V1.tickHz
const STILL: DriveCommand = { steer: 0, throttle: 0, brake: 1, parked: true }
/** A rival that has not moved for this long (s) is put back on the track, as the player can do with Reset. */
const STUCK_SECONDS = 2.5
/** The crash lab lets go of the car this long (s) before it reaches the wall. */
const RUN_UP_SECONDS = 0.6
/** The crash lab's last throw is for show, so the car comes apart this many times more easily. */
const FINALE_FRAILTY = 4

/** Rivals are always built the same way, so a race is always the same race. */
export const rivalCar = (starter: StarterId) => createStarter(starter, 0, () => 0.5)

/** A car standing on a point of the ground. On a slope it sits above the ground along the slope's normal, not straight up. */
export function standOn(vehicle: Pick<CompiledVehicle, 'restHeight'>, { ground, yaw, pitch = 0 }: SpawnPoint): Pose {
  const lift = vehicle.restHeight + 0.02
  return { position: [ground[0] + Math.sin(yaw) * Math.sin(pitch) * lift, ground[1] + Math.cos(pitch) * lift, ground[2] + Math.cos(yaw) * Math.sin(pitch) * lift], yaw, pitch }
}

/**
 * Everything that moves while driving, with nothing drawn: the place, the player's car, the rivals and the loose
 * things. The game and the tests both run this, so what the tests prove is what the player gets.
 */
export class DriveWorld {
  readonly sim: SimWorld
  readonly player: CarRig
  readonly rivals: Rival[] = []
  tickCount = 0
  private readonly trace: CoursePoint[] | null
  private readonly spawn: SpawnPoint

  constructor(rapier: Rapier, readonly environment: EnvironmentDefinition, car: CarDocument, vehicle: CompiledVehicle, spawn: SpawnPoint, options: VehicleOptions, private readonly challenge: ChallengeDefinition | null = null) {
    this.spawn = spawn
    this.sim = new SimWorld(rapier, PHYSICS_V1)
    for (const box of environment.boxes)
      this.sim.addStaticBox(box)
    for (const thing of environment.loose)
      this.sim.addLoose(thing)
    this.player = new CarRig(this.sim, car, vehicle, PHYSICS_V1, standOn(vehicle, spawn), options)
    this.trace = challenge?.race?.course ? traceCourse(challenge.race.course) : null
    for (const spec of challenge?.race?.rivals ?? []) {
      const rival = rivalCar(spec.starter)
      const compiled = compileVehicle(rival, getDefinition)
      if (compiled.ok)
        this.rivals.push({ starter: spec.starter, car: rival, spec, rig: new CarRig(this.sim, rival, compiled.vehicle, PHYSICS_V1, standOn(compiled.vehicle, spec.start), { ...options, steeringHelp: true }), run: initialRun(), nearest: null, stuck: 0 })
    }
  }

  /** One tick of the world. Until the run is on, every car stands on its brakes. */
  step(command: DriveCommand, running: boolean) {
    const rigs = [this.player, ...this.rivals.map(rival => rival.rig)]
    this.player.command = running ? command : STILL
    for (const rival of this.rivals)
      // Home on a track, a rival keeps going round. Stopping by the line would block it for whoever is still racing.
      rival.rig.command = running && (this.trace !== null || rival.run.status !== 'finished') ? this.drive(rival) : STILL
    for (const rig of rigs)
      rig.applyForces(DT)
    this.sim.step(DT)
    for (const rig of rigs)
      rig.refresh(DT)
    this.tickCount++
  }

  private drive(rival: Rival): DriveCommand {
    const { position, rotation, speed } = rival.rig.snapshot()
    const [x, y, z, w] = rotation
    const view = { x: position[0], z: position[2], yaw: Math.atan2(2 * (w * y + x * z), 1 - 2 * (y * y + x * x)), speed }
    if (!this.trace)
      return holdLane(rival.spec.start.ground[0], view)
    rival.nearest = nearestOnCourse(this.trace, view.x, view.z, rival.nearest)
    rival.stuck = speed < 0.3 ? rival.stuck + DT : 0
    if (rival.stuck > STUCK_SECONDS) {
      const point = this.trace[rival.nearest]!
      rival.stuck = 0
      rival.rig.reset(standOn(rival.rig.vehicle, { ground: [point.x, 0, point.z], yaw: Math.atan2(point.dx, point.dz) }))
    }
    return driveRival(rival.spec, view, this.trace, rival.nearest)
  }

  frame(): WorldFrame {
    return { cars: [this.player, ...this.rivals.map(rival => rival.rig)].map(rig => rig.state()), loose: this.sim.loosePoses() }
  }

  /** What the player's car did this tick, as the rules want it. */
  sample(tick = this.tickCount): TickSample {
    return { ...this.sampleOf(this.player, tick), rivalsHome: this.rivals.filter(rival => rival.run.status === 'finished').length, toppled: this.challenge?.rule === 'smash' ? this.sim.toppled() : 0 }
  }

  private sampleOf(rig: CarRig, tick: number): TickSample {
    const s = rig.snapshot()
    return {
      tick,
      position: s.position,
      forwardSpeed: s.forwardSpeed,
      speed: s.speed,
      brake: s.command.brake,
      throttle: s.command.throttle,
      lateralSpeed: s.lateralSpeed,
      hitSolid: s.hitSolid,
      groundedWheels: s.groundedWheels,
      wheelCount: rig.vehicle.wheels.length,
      upsideDown: s.upsideDown,
      wheelspin: isWheelspin(PHYSICS_V1, s.wheels.some(wheel => wheel.sliding), s.speed),
      kept: rig.kept,
      scraping: s.bodyContact,
    }
  }

  /** The go signal, for the rivals. */
  startRivals(tick = this.tickCount) {
    for (const rival of this.rivals)
      rival.run = startRun(rival.run, tick)
  }

  /**
   * Take the player's run on by one tick, and do in the world whatever the rules ask for: cut the motor in the coast
   * test, and set the car up again for the next go in the crash lab. The rivals' own races are kept here too.
   */
  advanceRun(run: RunState, tick = this.tickCount): RunState {
    if (!this.challenge)
      return run
    const next = stepRun(run, this.sample(tick), this.challenge, PHYSICS_V1.tickHz)
    for (const rival of this.rivals)
      rival.run = stepRun(rival.run, this.sampleOf(rival.rig, tick), this.challenge, PHYSICS_V1.tickHz)
    if (next.scratch.cut === 1 && run.scratch.cut !== 1)
      this.player.setOptions({ motor: false })
    if (next.status === 'running' && next.scratch.attempt !== undefined && next.scratch.attempt !== run.scratch.attempt) {
      this.player.frailty = next.scratch.finale === 1 ? FINALE_FRAILTY : 1
      this.setUp(next.scratch.level!)
    }
    return next
  }

  /** The next go in the crash lab: whole again, and thrown or dropped harder than before. */
  private setUp(level: number) {
    const { test, target } = this.challenge!.endurance!
    const { vehicle } = this.player
    if (test === 'drop') {
      this.player.reset({ position: [target[0], target[1] + vehicle.restHeight + level, target[2]], yaw: 0, pitch: this.challenge!.params.tilt ?? 0 })
      return
    }
    const nose = Math.max(...vehicle.boxes.map(box => box.centre[2] + box.half[2]), ...vehicle.wheels.map(wheel => wheel.position[2] + wheel.radius))
    this.player.reset(standOn(vehicle, { ground: [target[0], target[1], target[2] - nose - level * RUN_UP_SECONDS], yaw: 0 }))
    this.player.launch(level)
  }

  /** Which place each car is in, the player first: 1 is in front. Counted by gates passed, then who is nearer the next. */
  standing(run: RunState): number {
    if (this.rivals.length === 0 || !this.challenge)
      return 1
    const gates = [...this.challenge.checkpoints, ...(this.challenge.finish ? [this.challenge.finish] : [])]
    const progress = (of: RunState, rig: CarRig) => {
      if (of.status === 'finished')
        return Infinity
      const gate = gates[of.nextCheckpoint]
      const [x, , z] = rig.snapshot().position
      return of.nextCheckpoint * 1000 - (gate ? Math.hypot(gate.centre[0] - x, gate.centre[2] - z) : 0)
    }
    const mine = progress(run, this.player)
    return 1 + this.rivals.filter(rival => progress(rival.run, rival.rig) > mine).length
  }

  resetPlayer(point: SpawnPoint = this.spawn) {
    this.player.frailty = 1
    this.player.reset(standOn(this.player.vehicle, point))
  }

  setMotor(on: boolean) {
    this.player.setOptions({ motor: on })
  }

  dispose() {
    this.sim.destroy()
  }
}
