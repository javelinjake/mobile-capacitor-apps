import type { CarDocument, CompiledVehicle, EnvironmentDefinition, ReplayFrame, ReplayRecord, ReplayView, StarterId } from '@ld/brick-car-core'
import type { CarToDraw } from './game-view'
import type { RigState } from '@/lib/sim/car-rig'
import type { WorldFrame } from '@/lib/sim/drive-world'
import type { BodyPose } from '@/lib/sim/world'
import { compileVehicle, frameAt, getDefinition, POSE_STRIDE, sampleStride, sightLine, viewAt } from '@ld/brick-car-core'
import * as THREE from 'three'
import { rivalCar } from '@/lib/sim/drive-world'
import { quatFromYaw } from '@/lib/sim/vec'
import { GameView } from './game-view'
import { Film } from './moments'

export type ReplayCamera = 'auto' | ReplayView

/** Seconds after the last picture of a piece that it is still shown: samples are a fifteenth of a second apart. */
const GONE_AFTER = 0.1

const poseOf = ({ position, rotation }: ReplayFrame): BodyPose => ({ position, rotation })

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
  /** The slow-motion film of the best moment has started (true) or ended. */
  onFilm: ((showing: boolean) => void) | null = null
  private readonly radius: number
  private readonly position = new THREE.Vector3()
  private readonly look = new THREE.Vector3()
  private film: Film | null = null
  private shownFilm = false
  private ready = false
  private raf = 0
  private last = 0

  private constructor(private readonly view: GameView, private readonly environment: EnvironmentDefinition, private readonly replay: ReplayRecord, private readonly vehicles: CompiledVehicle[]) {
    const { length, width, height } = vehicles[0]!.dimensions
    this.radius = Math.max(length, width, height) / 2
    this.seek(0)
  }

  static async create(canvas: HTMLCanvasElement, car: CarDocument, environment: EnvironmentDefinition, replay: ReplayRecord, options: { lowQuality?: boolean } = {}): Promise<ReplayStage | null> {
    const cars: CarToDraw[] = []
    for (const document of [car, ...replay.rivals.map(rival => rivalCar(rival.starter as StarterId))]) {
      const compiled = compileVehicle(document, getDefinition)
      if (!compiled.ok)
        return null
      cars.push({ car: document, vehicle: compiled.vehicle })
    }
    const view = await GameView.create(canvas, environment, cars, options)
    const stage = new ReplayStage(view, environment, replay, cars.map(({ vehicle }) => vehicle))
    await view.warmUp()
    return stage
  }

  get duration() {
    return this.replay.duration
  }

  start() {
    this.last = performance.now()
    this.raf = requestAnimationFrame(this.frame)
  }

  seek(time: number) {
    this.stopFilm()
    this.time = Math.min(Math.max(0, time), this.replay.duration)
    this.shownFilm = this.replay.moment !== null && this.time > this.replay.moment.at
    this.draw(0)
  }

  restart() {
    this.seek(0)
    this.playing = true
  }

  /** Watch the best moment in slow motion, from several sides. */
  playFilm() {
    const { moment } = this.replay
    if (!moment)
      return
    this.shownFilm = true
    this.film = new Film(this.view, { moment, showAt: time => this.show(time) }, { radius: this.radius, clear: (from, to) => sightLine(this.environment, from, to) }, () => {})
    this.onFilm?.(true)
  }

  stopFilm() {
    if (!this.film)
      return
    this.film = null
    this.ready = false
    this.view.camera.fov = 55
    this.view.camera.updateProjectionMatrix()
    this.onFilm?.(false)
  }

  private carAt(frame: ReplayFrame, vehicle: CompiledVehicle, clumps: RigState['clumps']): RigState {
    const off = new Set(clumps.flatMap(clump => clump.ids))
    return {
      ...poseOf(frame),
      clumps,
      wheels: vehicle.wheels.map(({ instanceId, position }, index) => {
        const wheel = frame.wheels[index]
        if (off.has(instanceId))
          return null
        return { centre: [0, 0, 0], local: [position[0], wheel?.localY ?? position[1], position[2]], spin: wheel?.spin ?? 0, steerAngle: wheel?.steer ?? 0, compression: 0, inContact: true, surface: null, sliding: false, load: 0 }
      }),
    }
  }

  /** Everything as it was at a time. */
  private worldAt(time: number): WorldFrame {
    const { replay, vehicles } = this
    const still = (samples: readonly number[]) => poseOf(frameAt({ samples, stride: POSE_STRIDE, wheelCount: 0 }, time))
    const clumps = replay.clumps.filter(clump => clump.samples[0]! <= time + 1e-6 && (clump.until === null || time < clump.until - GONE_AFTER)).map(clump => ({ ids: clump.ids, ...still(clump.samples) }))
    const loose = this.environment.loose.map<BodyPose>(thing => ({ position: [...thing.at], rotation: quatFromYaw(thing.yaw ?? 0) }))
    for (const track of replay.loose) {
      if (track.index < loose.length)
        loose[track.index] = still(track.samples)
    }
    return {
      cars: [
        this.carAt(frameAt(replay, time), vehicles[0]!, clumps),
        ...replay.rivals.map((rival, index) => this.carAt(frameAt({ samples: rival.samples, stride: sampleStride(rival.wheelCount), wheelCount: rival.wheelCount }, time), vehicles[index + 1]!, [])),
      ],
      loose,
    }
  }

  private show(time: number) {
    const world = this.worldAt(time)
    this.view.pose(world, world, 1)
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame)
    const dt = Math.min((now - this.last) / 1000, 0.1)
    this.last = now
    this.step(dt)
  }

  private step(dt: number) {
    if (this.film) {
      if (this.film.advance(dt))
        return
      this.stopFilm()
    }
    const { moment } = this.replay
    if (this.playing) {
      this.time += dt * this.rate
      // Straight after the crash it is shown again, slowly, and then the replay carries on.
      if (moment && !this.shownFilm && this.camera === 'auto' && !this.reducedMotion && this.time > Math.min(moment.at + 0.8, this.replay.duration - 0.05)) {
        this.playFilm()
        return
      }
      if (this.time >= this.replay.duration) {
        this.time = this.replay.duration
        this.playing = false
      }
      this.onTime?.(this.time)
    }
    this.draw(dt)
  }

  /** Draw the current moment from the camera that is chosen. */
  private draw(dt: number) {
    this.show(this.time)
    const { root } = this.view.cars[0]!
    const { position } = root
    const forward = new THREE.Vector3(0, 0, 1).applyQuaternion(root.quaternion).setY(0).normalize()
    const left = new THREE.Vector3(forward.z, 0, -forward.x)
    const view: ReplayView = this.camera === 'auto' ? viewAt(this.replay.cameraHints, this.time) : this.camera
    const r = this.radius
    const wanted = position.clone()
    const target = position.clone()
    if (view === 'side') {
      wanted.addScaledVector(left, r * 3.6 + 0.4).addScaledVector(forward, -r * 0.6)
      wanted.y += r * 0.6 + 0.1
    }
    else if (view === 'low') {
      wanted.addScaledVector(forward, -r * 2.6 - 0.3).addScaledVector(left, -r * 1.7)
      wanted.y = Math.max(0.12, position.y - r * 0.1)
    }
    else if (view === 'top') {
      wanted.addScaledVector(forward, -r * 1.2)
      wanted.y += r * 6 + 0.5
    }
    else {
      wanted.addScaledVector(forward, -r * 3 - 0.4)
      wanted.y += r * 1.3 + 0.1
      target.addScaledVector(forward, r)
    }
    // Come closer rather than stand inside a wall.
    wanted.lerpVectors(target, wanted, Math.max(0.3, sightLine(this.environment, target.toArray(), wanted.toArray())))
    // Moving between shots is a glide, or a cut when reduced motion is on.
    const k = !this.ready || this.reducedMotion ? 1 : 1 - Math.exp(-Math.max(dt, 0.016) * (view === 'top' ? 4 : 7))
    this.ready = true
    this.position.lerp(wanted, k)
    this.look.lerp(target, k)
    this.view.camera.position.copy(this.position)
    this.view.camera.lookAt(this.look)
    this.view.render()
  }

  /** Lets a test or the dev console step time by hand. */
  advance(ms: number) {
    if (this.film) {
      this.step(ms / 1000)
      return
    }
    this.time = Math.min(this.replay.duration, this.time + ms / 1000)
    this.draw(0.016)
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.view.dispose()
  }
}
