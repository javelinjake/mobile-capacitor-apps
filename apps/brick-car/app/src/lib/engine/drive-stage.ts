import type { CarDocument, CompiledVehicle, DriveProblem, EnvironmentDefinition, Framing, Vec3 } from '@ld/brick-car-core'
import type { CameraMode } from './chase-camera'
import type { VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { compileVehicle, getDefinition, PHYSICS_V1, smartFraming, vehicleAssembly } from '@ld/brick-car-core'
import { createFixedStep } from '@ld/game'
import * as THREE from 'three'
import { DriveInput } from '@/lib/input/drive-input'
import { loadRapier } from '@/lib/sim/rapier'
import { VehicleSim } from '@/lib/sim/vehicle-sim'
import { SimWorld } from '@/lib/sim/world'
import { CarVisual } from './car-visual'
import { ChaseCamera } from './chase-camera'
import { Dust } from './dust'
import { buildEnvironment } from './environment-visual'

export interface StageOptions {
  car: CarDocument
  environment: EnvironmentDefinition
  /** The ground point under the car at the start, and which way it faces (radians about up, 0 = along +z). */
  spawn: { ground: Vec3, yaw: number, pitch?: number }
  steeringHelp: boolean
  /** False in gravity-only challenges. */
  motor: boolean
  cameraMode: CameraMode | 'smart'
  lowQuality?: boolean
  /** Dust and smoke: off for reduced effects. */
  effects?: boolean
}

export type StageResult
  = | { ok: true, stage: DriveStage }
    | { ok: false, problems: DriveProblem[] }

const STEP_MS = 1000 / PHYSICS_V1.tickHz

/**
 * One driving session: the physics world, the car, the environment, the camera and the loop that ties them together.
 * Physics runs at a fixed 60 Hz whatever the screen does, and the picture is blended between ticks. Challenge rules,
 * recording and the HUD hook in through `onTick` and `onFrame`.
 */
export class DriveStage {
  readonly input = new DriveInput()
  readonly warnings: DriveProblem[]
  tickCount = 0
  onTick: ((snapshot: VehicleSnapshot, tick: number) => void) | null = null
  onFrame: ((snapshot: VehicleSnapshot) => void) | null = null
  /** The page was hidden or the app went to the background: the UI should show the pause menu. */
  onBackground: (() => void) | null = null
  /** A wall or prop was hit, or the car stopped suddenly. `strength` is roughly the speed lost, m/s. */
  onImpact: ((strength: number) => void) | null = null
  private lastForward = 0
  private wasHit = false
  private readonly dust = new Dust()

  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera: THREE.PerspectiveCamera
  private readonly chase: ChaseCamera
  private readonly visual: CarVisual
  private readonly sim: SimWorld
  private readonly vehicleSim: VehicleSim
  private readonly stepper = createFixedStep(STEP_MS)
  private readonly sun: THREE.DirectionalLight
  private readonly disposeEnvironment: () => void
  private readonly resizeObserver: ResizeObserver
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
  private readonly spawnPose: { position: [number, number, number], yaw: number, pitch: number }
  private readonly tmpForward = new THREE.Vector3()

  private constructor(private readonly canvas: HTMLCanvasElement, options: StageOptions, vehicle: CompiledVehicle, warnings: DriveProblem[], rapier: Awaited<ReturnType<typeof loadRapier>>) {
    this.warnings = warnings
    const quality = options.lowQuality ? 'low' : 'high'
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: quality === 'high', powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, quality === 'high' ? 2 : 1.5))
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = quality === 'high'
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap

    this.scene.background = new THREE.Color(options.environment.look.sky)
    this.scene.fog = new THREE.Fog(options.environment.look.sky, 10, 45)
    this.scene.add(new THREE.HemisphereLight('#ffffff', options.environment.look.ground, 1.5))
    this.sun = new THREE.DirectionalLight('#fff4e0', 2.4)
    this.sun.castShadow = quality === 'high'
    this.sun.shadow.mapSize.set(1024, 1024)
    const extent = 2.5
    Object.assign(this.sun.shadow.camera, { left: -extent, right: extent, top: extent, bottom: -extent, near: 0.5, far: 20 })
    this.sun.shadow.bias = -0.0008
    this.scene.add(this.sun, this.sun.target)

    const environment = buildEnvironment(options.environment)
    this.disposeEnvironment = environment.dispose
    this.scene.add(environment.group)

    this.sim = new SimWorld(rapier, PHYSICS_V1)
    for (const box of options.environment.boxes)
      this.sim.addStaticBox(box)

    const [gx, gy, gz] = options.spawn.ground
    const pitch = options.spawn.pitch ?? 0
    // On a slope the car sits above the ground along the slope's normal, not straight up.
    const lift = vehicle.restHeight + 0.02
    this.spawnPose = { position: [gx, gy + Math.cos(pitch) * lift, gz - Math.sin(pitch) * lift], yaw: options.spawn.yaw, pitch }
    this.vehicleSim = new VehicleSim(this.sim, vehicle, PHYSICS_V1, this.spawnPose, { steeringHelp: options.steeringHelp, motor: options.motor })

    const members = new Set(vehicleAssembly(options.car, getDefinition)?.instanceIds ?? [])
    this.visual = new CarVisual(options.car, vehicle, members)
    this.scene.add(this.visual.root)
    this.dust.enabled = options.effects !== false
    this.scene.add(this.dust.points)
    this.visual.snap(this.vehicleSim.snapshot())

    this.camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 80)
    const radius = Math.max(vehicle.dimensions.length, vehicle.dimensions.width, vehicle.dimensions.height) / 2
    this.chase = new ChaseCamera(this.camera, radius)
    this.chase.occlude = (from, to) => this.occlusion(from, to)
    this.setCameraMode(options.cameraMode)

    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
    document.addEventListener('visibilitychange', this.onVisibility)
  }

  static async create(canvas: HTMLCanvasElement, options: StageOptions): Promise<StageResult> {
    const compiled = compileVehicle(options.car, getDefinition)
    if (!compiled.ok)
      return { ok: false, problems: compiled.problems }
    const rapier = await loadRapier()
    return { ok: true, stage: new DriveStage(canvas, options, compiled.vehicle, compiled.warnings, rapier) }
  }

  get vehicle() {
    return this.vehicleSim.vehicle
  }

  get snapshot(): VehicleSnapshot {
    return this.vehicleSim.snapshot()
  }

  get simTime() {
    return this.tickCount / PHYSICS_V1.tickHz
  }

  get isPaused() {
    return this.paused
  }

  /** The renderer, world and car are exposed read-only for challenge code that needs to measure the world. */
  get world() {
    return this.sim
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

  /** While false the car sits still and input is ignored: the countdown before a run. */
  setRunning(running: boolean) {
    this.running = running
    if (!running)
      this.input.clear()
  }

  /** Cut or restore the motor mid-run (the coast test cuts it at a gate). */
  setMotor(on: boolean) {
    this.vehicleSim.setOptions({ motor: on })
  }

  /** Put the car down on a point of ground, upright and still, facing a heading. Used by reset. */
  resetOnGround(ground: Vec3, yaw: number, pitch = 0) {
    const lift = this.vehicleSim.vehicle.restHeight + 0.02
    this.reset({ position: [ground[0], ground[1] + Math.cos(pitch) * lift, ground[2] - Math.sin(pitch) * lift], yaw, pitch })
  }

  setSteeringHelp(on: boolean) {
    this.vehicleSim.setOptions({ steeringHelp: on })
  }

  /** `smart` lets the camera pick its own framing when it is calm and safe; the others are fixed. */
  setCameraMode(mode: CameraMode | 'smart') {
    this.smart = mode === 'smart'
    this.framing = mode === 'smart' ? 'chase' : mode
    this.lastFramingChange = this.simTime
    this.chase.setMode(this.framing)
  }

  /** How far from `from` towards `to` the camera can go before it meets a wall or prop. */
  private occlusion(from: THREE.Vector3, to: THREE.Vector3) {
    const direction = new THREE.Vector3().subVectors(to, from)
    const length = direction.length()
    if (length < 1e-4)
      return 1
    direction.divideScalar(length)
    const ray = new this.sim.rapier.Ray({ x: from.x, y: from.y, z: from.z }, { x: direction.x, y: direction.y, z: direction.z })
    const hit = this.sim.world.castRay(ray, length, true, undefined, undefined, undefined, this.vehicleSim.body)
    return hit ? Math.max(0, (hit.timeOfImpact - 0.15) / length) : 1
  }

  /** Dirt and smoke from the wheels: dust on soft ground at speed, smoke from tyres that are sliding. */
  private throwDust(dt: number) {
    const snapshot = this.vehicleSim.snapshot()
    for (const wheel of snapshot.wheels) {
      if (!wheel.inContact || !wheel.surface)
        continue
      const soft = wheel.surface === 'mud' || wheel.surface === 'grass'
      const rate = wheel.sliding ? 40 : soft && snapshot.speed > 1.2 ? Math.min(30, snapshot.speed * 5) : 0
      if (rate > 0)
        this.dust.emit(wheel.centre, snapshot.linearVelocity, wheel.surface, rate, dt)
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
      const ray = new this.sim.rapier.Ray(
        { x: snapshot.position[0], y: snapshot.position[1], z: snapshot.position[2] },
        { x: snapshot.linearVelocity[0] / speed, y: 0, z: snapshot.linearVelocity[2] / speed },
      )
      const hit = this.sim.world.castRay(ray, 6, true, undefined, undefined, undefined, this.vehicleSim.body)
      this.hazard = hit && this.sim.solidKindOf(hit.collider) ? hit.timeOfImpact : 99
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

  setCameraLocked(locked: boolean) {
    this.chase.locked = locked
  }

  /** Back to the start (or a given pose): upright, stopped, no leftover forces. */
  reset(pose?: { position: [number, number, number], yaw: number, pitch?: number }) {
    this.vehicleSim.reset(pose ?? this.spawnPose)
    this.visual.snap(this.vehicleSim.snapshot())
    this.chase.snap()
    this.stepper.reset()
    this.input.clear()
  }

  private tick() {
    if (this.running)
      this.vehicleSim.command = this.input.command()
    else
      this.vehicleSim.command = { steer: 0, throttle: 0, brake: 1 }
    this.vehicleSim.applyForces(STEP_MS / 1000)
    this.sim.step(STEP_MS / 1000)
    this.vehicleSim.refreshSnapshot()
    this.tickCount++
    const snapshot = this.vehicleSim.snapshot()
    this.visual.push(snapshot)
    const lost = this.lastForward - snapshot.forwardSpeed
    if ((snapshot.hitSolid && !this.wasHit) || lost > 2)
      this.onImpact?.(Math.max(lost, 1))
    this.wasHit = snapshot.hitSolid
    this.lastForward = snapshot.forwardSpeed
    this.onTick?.(snapshot, this.tickCount)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const delta = Math.min(now - this.last, 100)
    this.last = now
    this.render(delta)
  }

  /** Run the simulation and draw for this many milliseconds, as if frames were arriving. Used by tests and the dev console. */
  advance(ms: number) {
    if (this.disposed)
      return
    // Step the simulation without drawing every tick, then draw once: far faster than real frames on a slow renderer.
    const ticks = Math.round(ms / STEP_MS)
    for (let i = 0; i < ticks; i++) {
      if (!this.paused)
        this.tick()
    }
    this.render(0)
  }

  private render(delta: number) {
    const alpha = this.paused ? 1 : this.stepper.advance(delta, () => this.tick())
    this.visual.draw(alpha)

    const position = this.visual.root.position
    this.tmpForward.set(0, 0, 1).applyQuaternion(this.visual.root.quaternion)
    this.throwDust(delta / 1000)
    this.updateSmart(this.vehicleSim.snapshot())
    this.chase.update(delta / 1000, position, this.tmpForward, this.vehicleSim.snapshot().speed)
    this.sun.position.set(position.x + 4, position.y + 8, position.z + 3)
    this.sun.target.position.copy(position)
    this.renderer.render(this.scene, this.camera)
    this.onFrame?.(this.vehicleSim.snapshot())
  }

  private onVisibility = () => {
    if (document.hidden) {
      this.setPaused(true)
      this.onBackground?.()
    }
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
  }

  dispose() {
    this.disposed = true
    this.stop()
    document.removeEventListener('visibilitychange', this.onVisibility)
    this.resizeObserver.disconnect()
    this.vehicleSim.dispose()
    this.visual.dispose()
    this.dust.dispose()
    this.disposeEnvironment()
    this.sim.destroy()
    this.renderer.dispose()
  }
}
