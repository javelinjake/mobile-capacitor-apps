import type { CarDocument, ChallengeDefinition, CompiledVehicle, DriveProblem, EnvironmentDefinition, Framing, RunState, Vec3 } from '@ld/brick-car-core'
import type { CameraMode } from './chase-camera'
import type { CarToDraw } from './game-view'
import type { SpawnPoint, WorldFrame } from '@/lib/sim/drive-world'
import type { VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { compileVehicle, FILM, getDefinition, PHYSICS_V1, sightLine, smartFraming } from '@ld/brick-car-core'
import { createFixedStep } from '@ld/game'
import * as THREE from 'three'
import { FrameWatch } from '@/lib/graphics'
import { DriveInput } from '@/lib/input/drive-input'
import { DriveWorld, rivalCar } from '@/lib/sim/drive-world'
import { loadRapier } from '@/lib/sim/rapier'
import { ChaseCamera } from './chase-camera'
import { Dust } from './dust'
import { GameView } from './game-view'
import { LabCamera } from './lab-camera'
import { Film, MomentKeeper, showAt } from './moments'

export interface StageOptions {
  car: CarDocument
  environment: EnvironmentDefinition
  /** What is being attempted: it says where to start, who else is driving, and what the crash lab does. */
  challenge: ChallengeDefinition
  steeringHelp: boolean
  cameraMode: CameraMode | 'smart'
  lowQuality?: boolean
  /** Dust, smoke and slow motion: off for reduced effects. */
  effects?: boolean
}

export type StageResult
  = | { ok: true, stage: DriveStage }
    | { ok: false, problems: DriveProblem[] }

/** A crash that breaks the car counts as this much harder (m/s) than one that does not, when choosing which to show. */
const BROKE = 5
const STEP_MS = 1000 / PHYSICS_V1.tickHz

/**
 * One driving session: the world and everything moving in it, the view of it, and the loop that ties them together.
 * Physics runs at a fixed 60 Hz whatever the screen does, and the picture is blended between ticks. Challenge rules,
 * recording and the HUD hook in through `onTick` and `onFrame`.
 */
export class DriveStage {
  readonly input = new DriveInput()
  onTick: ((snapshot: VehicleSnapshot, tick: number, frame: WorldFrame) => void) | null = null
  onFrame: ((snapshot: VehicleSnapshot) => void) | null = null
  /** The page was hidden or the app went to the background: the UI should show the pause menu. */
  onBackground: (() => void) | null = null
  /** A wall or prop was hit, the car landed hard, or stopped suddenly. `strength` is roughly the speed lost, m/s. */
  onImpact: ((strength: number) => void) | null = null
  /** Pieces came off the player's car. */
  onBreak: ((pieces: number) => void) | null = null
  /** The graphics were lost: the stage cannot carry on. */
  onLost: (() => void) | null = null
  private nextGate: Vec3 | null = null
  private readonly moments = new MomentKeeper()
  private film: { film: Film, done: () => void } | null = null
  private slowFor = 0
  private airborne: { at: number, point: Vec3 } | null = null
  private lastForward = 0
  private wasHit = false
  private readonly dust = new Dust()
  private readonly chase: ChaseCamera
  private readonly lab: LabCamera | null
  private readonly radius: number
  private readonly stepper = createFixedStep(STEP_MS)
  private raf = 0
  private last = 0
  private disposed = false
  private smart = false
  private framing: CameraMode = 'chase'
  private lastFramingChange = -10
  private lastImpact = -10
  private smartCheckedAt = 0
  private hazard = 99
  private paused = false
  private running = true
  private frameMs = 16
  /** How well the phone has kept up with the driving. */
  readonly watch = new FrameWatch()
  private readonly forward = new THREE.Vector3()

  private constructor(private readonly drive: DriveWorld, private readonly view: GameView, private readonly options: StageOptions, readonly warnings: DriveProblem[]) {
    const { vehicle } = drive.player
    this.dust.enabled = options.effects !== false
    this.view.scene.add(this.dust.points)
    this.view.onLost = () => {
      this.stop()
      this.onLost?.()
    }
    this.view.snap(drive.frame())
    this.radius = Math.max(vehicle.dimensions.length, vehicle.dimensions.width, vehicle.dimensions.height) / 2
    this.chase = new ChaseCamera(this.view.camera, this.radius)
    this.lab = options.challenge.endurance ? new LabCamera(this.view.camera, options.challenge.endurance, this.radius) : null
    this.chase.occlude = (from, to) => drive.sim.clearTo([from.x, from.y, from.z], [to.x, to.y, to.z])
    this.setCameraMode(options.cameraMode)
    drive.player.onKnock = (strength, point) => this.knocked(strength, point)
    drive.player.onBreak = ({ clumps, strength, point }) => {
      if (this.options.effects !== false && strength > 2)
        this.slowFor = FILM.liveSeconds
      // Losing pieces is always the thing to watch, however soft the hit that did it.
      this.markCrash(strength + BROKE, point)
      this.onBreak?.(clumps.flat().length)
    }
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  static async create(canvas: HTMLCanvasElement, options: StageOptions): Promise<StageResult> {
    const compiled = compileVehicle(options.car, getDefinition)
    if (!compiled.ok)
      return { ok: false, problems: compiled.problems }
    const { challenge, environment, car } = options
    const cars: CarToDraw[] = [{ car, vehicle: compiled.vehicle }, ...(challenge.race?.rivals ?? []).flatMap(({ starter }) => {
      const rival = rivalCar(starter)
      const built = compileVehicle(rival, getDefinition)
      return built.ok ? [{ car: rival, vehicle: built.vehicle }] : []
    })]
    const [rapier, view] = await Promise.all([loadRapier(), GameView.create(canvas, environment, cars, { lowQuality: options.lowQuality })])
    const drive = new DriveWorld(rapier, environment, car, compiled.vehicle, challenge.start, { steeringHelp: options.steeringHelp, motor: challenge.power === 'powered' }, challenge)
    const stage = new DriveStage(drive, view, options, compiled.warnings)
    stage.aimCamera(0)
    await view.warmUp()
    return { ok: true, stage }
  }

  get tickCount() {
    return this.drive.tickCount
  }

  get vehicle(): CompiledVehicle {
    return this.drive.player.vehicle
  }

  get rivals() {
    return this.drive.rivals.map(({ starter, rig }) => ({ starter, wheelCount: rig.vehicle.wheels.length }))
  }

  get snapshot(): VehicleSnapshot {
    return this.drive.player.snapshot()
  }

  /** The share of the car still on it, 0 to 1. */
  get kept() {
    return this.drive.player.kept
  }

  get simTime() {
    return this.tickCount / PHYSICS_V1.tickHz
  }

  get isPaused() {
    return this.paused
  }

  /** Frames a second lately, and what a frame costs, for the test build's readout. */
  get performance() {
    return { fps: 1000 / this.frameMs, ...this.view.cost }
  }

  start() {
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  stop() {
    cancelAnimationFrame(this.raf)
    this.raf = 0
  }

  setPaused(paused: boolean) {
    if (this.paused === paused)
      return
    this.paused = paused
    this.input.clear()
    this.stepper.reset()
    this.last = performance.now()
  }

  /** While false every car sits still and input is ignored: the countdown before a run. */
  setRunning(running: boolean) {
    this.running = running
    if (!running)
      this.input.clear()
  }

  /** The go signal, for the rivals. */
  go() {
    this.moments.clear()
    this.drive.startRivals()
    this.setRunning(true)
  }

  /** Take the run on by the tick that has just happened. */
  advanceRun(run: RunState): RunState {
    const next = this.drive.advanceRun(run)
    // The crash lab has put the car back for another go: nothing should glide across the room to get there.
    if (next.scratch.attempt !== run.scratch.attempt && next.status === 'running') {
      this.moments.clear()
      this.settle()
    }
    return next
  }

  /** Show where to drive next, for a course with gates to go through in order. */
  pointAhead(run: RunState | null) {
    const { checkpoints, finish } = this.options.challenge
    const next = run?.status === 'running' && checkpoints.length > 1 ? checkpoints[run.nextCheckpoint] ?? finish : null
    this.nextGate = next?.centre ?? null
  }

  /** Which place the player is in now: 1 is in front. */
  standing(run: RunState) {
    return this.drive.standing(run)
  }

  /** Put the car down whole on a point of ground, upright and still, facing a heading. */
  resetOnGround(point: SpawnPoint) {
    this.drive.resetPlayer(point)
    this.settle()
    this.input.clear()
  }

  /** The car has been moved by hand: draw it there at once, and look at it from behind. */
  private settle() {
    this.view.snap(this.drive.frame())
    this.airborne = null
    this.lastForward = 0
    this.lab?.snap()
    this.chase.snap()
    this.stepper.reset()
  }

  setMotor(on: boolean) {
    this.drive.setMotor(on)
  }

  setSteeringHelp(on: boolean) {
    this.drive.player.setOptions({ steeringHelp: on })
  }

  /** `smart` lets the camera pick its own framing when it is calm and safe; the others are fixed. */
  setCameraMode(mode: CameraMode | 'smart') {
    this.smart = mode === 'smart'
    this.framing = mode === 'smart' ? 'chase' : mode
    this.lastFramingChange = this.simTime
    this.chase.setMode(this.framing)
  }

  setCameraLocked(locked: boolean) {
    this.chase.locked = locked
  }

  /** The best crash or jump so far. Ask when the run is over: it closes the one being filmed. */
  footage() {
    return this.moments.finish()
  }

  /** Watch the best moment in slow motion from several sides. `done` is called when it ends or is skipped. */
  playFilm(onCut: (index: number, count: number) => void, done: () => void): boolean {
    const footage = this.footage()
    if (!footage)
      return false
    const { moment, frames } = footage
    const clear = (from: Vec3, to: Vec3) => sightLine(this.options.environment, from, to)
    this.view.pointTo(null, 0)
    this.film = { film: new Film(this.view, { moment, showAt: time => showAt(this.view, frames, time) }, { radius: this.radius, clear }, onCut), done }
    return true
  }

  endFilm() {
    const film = this.film
    this.film = null
    // Back to where everything is now, seen from where the player drives.
    this.view.snap(this.drive.frame())
    this.chase.setMode(this.framing)
    this.chase.snap()
    this.last = performance.now()
    film?.done()
  }

  private heading(): Vec3 {
    const { linearVelocity: [x, , z] } = this.snapshot
    const speed = Math.hypot(x, z)
    if (speed > 0.3)
      return [x / speed, 0, z / speed]
    this.forward.set(0, 0, 1).applyQuaternion(this.view.cars[0]!.root.quaternion)
    const level = Math.hypot(this.forward.x, this.forward.z) || 1
    return [this.forward.x / level, 0, this.forward.z / level]
  }

  private knocked(strength: number, point: readonly [number, number, number]) {
    this.lastImpact = this.simTime
    this.onImpact?.(strength)
    if (strength > FILM.hardKnock)
      this.markCrash(strength, point)
  }

  private markCrash(strength: number, point: readonly [number, number, number]) {
    // Coming down from a jump, the jump is the moment, and `followFlight` marks it with where it took off.
    if (this.options.challenge.rule === 'stunt' && this.airborne)
      return
    this.moments.mark({ kind: 'crash', at: this.simTime, point: [...point], heading: [...this.travelling], takeoff: null, strength })
  }

  /** Which way the car was going before this tick, which a crash may have turned round. */
  private travelling: Vec3 = [0, 0, 1]

  private followFlight(snapshot: VehicleSnapshot) {
    const flying = snapshot.groundedWheels === 0 && !snapshot.bodyContact
    if (flying) {
      this.airborne ??= { at: this.simTime, point: [...snapshot.position] }
      return
    }
    const jump = this.airborne
    this.airborne = null
    if (jump && this.simTime - jump.at >= FILM.airSeconds)
      this.moments.mark({ kind: 'jump', at: this.simTime, point: [...snapshot.position], heading: [...this.travelling], takeoff: { at: jump.at, point: [...jump.point] }, strength: 4 + (this.simTime - jump.at) * 3 })
  }

  private tick() {
    if (this.running && this.snapshot.speed > 0.5)
      this.travelling = this.heading()
    this.drive.step(this.input.command(), this.running)
    const snapshot = this.snapshot
    const frame = this.drive.frame()
    this.view.push(frame)
    this.followFlight(snapshot)
    this.moments.push(this.simTime, frame)
    if (snapshot.hitSolid && !this.wasHit)
      this.onImpact?.(Math.max(this.lastForward - snapshot.forwardSpeed, 1))
    this.wasHit = snapshot.hitSolid
    this.lastForward = snapshot.forwardSpeed
    this.onTick?.(snapshot, this.tickCount, frame)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    if (this.running && !this.paused)
      this.watch.add(now - this.last)
    const delta = Math.min(now - this.last, 100)
    this.last = now
    if (delta > 0)
      this.frameMs += (delta - this.frameMs) * 0.05
    this.render(delta)
  }

  /** Run the simulation and draw for this many milliseconds, as if frames were arriving. Used by tests and the dev console. */
  advance(ms: number) {
    if (this.disposed)
      return
    if (this.film) {
      this.render(ms)
      return
    }
    // Step the simulation without drawing every tick, then draw once: far faster than real frames on a slow renderer.
    const ticks = Math.round(ms / STEP_MS)
    for (let i = 0; i < ticks; i++) {
      if (!this.paused)
        this.tick()
    }
    this.view.blend(1)
    this.view.pointTo(this.nextGate, this.simTime)
    for (let i = 0; i < 20; i++)
      this.aimCamera(ms / 20000)
    this.view.render()
    this.onFrame?.(this.snapshot)
  }

  private aimCamera(dt: number) {
    const { root } = this.view.cars[0]!
    if (this.lab) {
      this.lab.update(dt, root.position)
      return
    }
    this.forward.set(0, 0, 1).applyQuaternion(root.quaternion)
    this.chase.update(dt, root.position, this.forward, this.snapshot.speed)
  }

  private render(delta: number) {
    if (this.film) {
      if (!this.film.film.advance(delta / 1000))
        this.endFilm()
      return
    }
    // A break is shown slowed down for a moment. Ticks still arrive one at a time, so nothing about the run changes.
    const rate = this.slowFor > 0 ? FILM.liveRate : 1
    this.slowFor = Math.max(0, this.slowFor - delta / 1000)
    const alpha = this.paused ? 1 : this.stepper.advance(delta * rate, () => this.tick())
    this.view.blend(alpha)
    this.view.pointTo(this.nextGate, this.simTime)
    this.throwDust(this.paused ? 0 : delta / 1000 * rate)
    this.updateSmart(this.snapshot)
    this.aimCamera(delta / 1000)
    this.view.render()
    this.onFrame?.(this.snapshot)
  }

  /** Dirt and smoke from the wheels: dust on soft ground at speed, smoke from tyres that are sliding. */
  private throwDust(dt: number) {
    for (const { sim } of [this.drive.player, ...this.drive.rivals.map(rival => rival.rig)]) {
      const snapshot = sim.snapshot()
      for (const wheel of snapshot.wheels) {
        if (!wheel.inContact || !wheel.surface)
          continue
        const soft = wheel.surface === 'mud' || wheel.surface === 'grass'
        const rate = wheel.sliding ? 40 : soft && snapshot.speed > 1.2 ? Math.min(30, snapshot.speed * 5) : 0
        if (rate > 0)
          this.dust.emit(wheel.centre, snapshot.linearVelocity, wheel.surface, rate, dt)
      }
    }
    this.dust.update(dt)
  }

  /** The smart camera: look at the calm-and-safe conditions a few times a second and move to a new framing if allowed. */
  private updateSmart(snapshot: VehicleSnapshot) {
    if (!this.smart || this.simTime - this.smartCheckedAt < 0.2)
      return
    this.smartCheckedAt = this.simTime
    if (snapshot.hitSolid)
      this.lastImpact = this.simTime
    const speed = Math.hypot(snapshot.linearVelocity[0], snapshot.linearVelocity[2])
    if (speed > 0.5) {
      this.hazard = this.drive.sim.hazardAhead(snapshot.position, snapshot.linearVelocity)
    }
    else {
      this.hazard = 99
    }
    const next = smartFraming({
      now: this.simTime,
      lastChange: this.lastFramingChange,
      current: this.framing as Framing,
      locked: this.chase.locked,
      steering: Math.abs(snapshot.command.steer),
      speed,
      yawRate: snapshot.angularVelocity[1],
      sinceImpact: this.simTime - this.lastImpact,
      hazardDistance: this.hazard,
      upsideDown: snapshot.upsideDown,
      airborne: snapshot.groundedWheels === 0,
      clearView: this.chase.clearance > 0.95,
    })
    if (next) {
      this.framing = next
      this.lastFramingChange = this.simTime
      this.chase.setMode(next)
    }
  }

  private onVisibility = () => {
    if (document.hidden) {
      this.setPaused(true)
      this.onBackground?.()
    }
  }

  dispose() {
    this.disposed = true
    this.stop()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.dust.dispose()
    this.view.dispose()
    this.drive.dispose()
  }
}
