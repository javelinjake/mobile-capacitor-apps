import type { CarDocument, CompiledVehicle, EnvironmentDefinition, ReplayRecord, ReplayView } from '@ld/brick-car-core'
import type { VehicleSnapshot } from '@/lib/sim/vehicle-sim'
import { compileVehicle, frameAt, getDefinition, vehicleAssembly, viewAt } from '@ld/brick-car-core'
import * as THREE from 'three'
import { rotate } from '@/lib/sim/vec'
import { CarVisual } from './car-visual'
import { buildEnvironment } from './environment-visual'

export type ReplayCamera = 'auto' | ReplayView

/**
 * Plays a recorded run back. It draws the exact car the run used (from its snapshot, not the saved car, which may have
 * been edited since) at the recorded places, so what you watch is what happened, whatever the physics engine would do.
 */
export class ReplayStage {
  time = 0
  playing = true
  rate = 1
  camera: ReplayCamera = 'auto'
  reducedMotion = false
  onTime: ((time: number) => void) | null = null
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly three = new THREE.PerspectiveCamera(55, 16 / 9, 0.05, 90)
  private readonly visual: CarVisual
  private readonly disposeEnv: () => void
  private readonly resizeObserver: ResizeObserver
  private readonly radius: number
  private readonly position = new THREE.Vector3()
  private readonly look = new THREE.Vector3()
  private ready = false
  private raf = 0
  private last = 0

  private constructor(private readonly canvas: HTMLCanvasElement, car: CarDocument, environment: EnvironmentDefinition, private readonly replay: ReplayRecord, vehicle: CompiledVehicle) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.scene.background = new THREE.Color(environment.look.sky)
    this.scene.fog = new THREE.Fog(environment.look.sky, 10, 45)
    this.scene.add(new THREE.HemisphereLight('#ffffff', environment.look.ground, 1.5))
    const sun = new THREE.DirectionalLight('#fff4e0', 2.4)
    sun.position.set(4, 8, 3)
    this.scene.add(sun)
    const env = buildEnvironment(environment)
    this.disposeEnv = env.dispose
    this.scene.add(env.group)
    const members = new Set(vehicleAssembly(car, getDefinition)?.instanceIds ?? [])
    this.visual = new CarVisual(car, vehicle, members)
    this.scene.add(this.visual.root)
    this.radius = Math.max(vehicle.dimensions.length, vehicle.dimensions.width, vehicle.dimensions.height) / 2
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
    this.seek(0)
  }

  static create(canvas: HTMLCanvasElement, car: CarDocument, environment: EnvironmentDefinition, replay: ReplayRecord): ReplayStage | null {
    const compiled = compileVehicle(car, getDefinition)
    return compiled.ok ? new ReplayStage(canvas, car, environment, replay, compiled.vehicle) : null
  }

  get duration() {
    return this.replay.duration
  }

  start() {
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  seek(time: number) {
    this.time = Math.min(Math.max(0, time), this.replay.duration)
    this.draw(0)
  }

  restart() {
    this.seek(0)
    this.playing = true
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min((now - this.last) / 1000, 0.1)
    this.last = now
    if (this.playing) {
      this.time += dt * this.rate
      if (this.time >= this.replay.duration) {
        this.time = this.replay.duration
        this.playing = false
      }
      this.onTime?.(this.time)
    }
    this.draw(dt)
  }

  /** Draw the current moment. `advance(ms)` lets a test or the dev console step time by hand. */
  draw(dt: number) {
    const frame = frameAt(this.replay, this.time)
    const state: VehicleSnapshot = {
      position: frame.position,
      rotation: frame.rotation,
      linearVelocity: [0, 0, 0],
      angularVelocity: [0, 0, 0],
      forwardSpeed: 0,
      lateralSpeed: 0,
      command: { steer: 0, throttle: 0, brake: 0 },
      speed: 0,
      wheels: frame.wheels.map((wheel, index) => ({
        centre: [0, 0, 0],
        local: [this.visual.vehicle.wheels[index]!.position[0], wheel.localY, this.visual.vehicle.wheels[index]!.position[2]],
        spin: wheel.spin,
        steerAngle: wheel.steer,
        compression: 0,
        inContact: true,
        surface: null,
        sliding: false,
        load: 0,
      })),
      upsideDown: false,
      reversing: false,
      groundedWheels: 4,
      bodyContact: false,
      hitSolid: false,
    }
    this.visual.snap(state)

    const position = new THREE.Vector3(...frame.position)
    const forward = new THREE.Vector3(...rotate(frame.rotation, [0, 0, 1]))
    const left = new THREE.Vector3(...rotate(frame.rotation, [1, 0, 0]))
    forward.y = 0
    forward.normalize()
    left.y = 0
    left.normalize()
    const view: ReplayView = this.camera === 'auto' ? viewAt(this.replay.cameraHints, this.time) : this.camera
    const r = this.radius
    const wanted = new THREE.Vector3()
    const target = position.clone()
    if (view === 'side') {
      wanted.copy(position).addScaledVector(left, r * 3.6).addScaledVector(forward, -r * 0.6)
      wanted.y = position.y + r * 0.5
    }
    else if (view === 'low') {
      wanted.copy(position).addScaledVector(forward, -r * 2.4).addScaledVector(left, -r * 1.6)
      wanted.y = position.y - r * 0.15
    }
    else if (view === 'top') {
      wanted.copy(position)
      wanted.y = position.y + r * 6.5
      wanted.addScaledVector(forward, -r * 0.8)
    }
    else {
      wanted.copy(position).addScaledVector(forward, -r * 3).add(new THREE.Vector3(0, r * 1.3, 0))
      target.addScaledVector(forward, r)
    }
    // Moving between shots is a glide, or a cut when reduced motion is on.
    if (!this.ready || this.reducedMotion) {
      this.position.copy(wanted)
      this.look.copy(target)
      this.ready = true
    }
    else {
      const k = 1 - Math.exp(-Math.max(dt, 0.016) * (view === 'top' ? 4 : 6))
      this.position.lerp(wanted, k)
      this.look.lerp(target, k)
    }
    this.three.position.copy(this.position)
    this.three.lookAt(this.look)
    this.renderer.render(this.scene, this.three)
  }

  advance(ms: number) {
    this.time = Math.min(this.replay.duration, this.time + ms / 1000)
    this.draw(0.016)
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    this.renderer.setSize(width, height, false)
    this.three.aspect = width / height
    this.three.updateProjectionMatrix()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect()
    this.visual.dispose()
    this.disposeEnv()
    this.renderer.dispose()
  }
}
