import type { CarDocument, CompiledVehicle, EnvironmentDefinition } from '@ld/brick-car-core'
import type { PlaceVisual } from './place'
import type { WorldFrame } from '@/lib/sim/drive-world'
import * as THREE from 'three'
import { NextGate } from './next-gate'
import { loadPlace } from './place'
import { RigVisual } from './rig-visual'

export interface CarToDraw {
  car: CarDocument
  vehicle: CompiledVehicle
}

export interface GameViewOptions {
  lowQuality?: boolean
}

/** Metres either side of the car that its shadow map covers. */
const SHADOW_REACH = 3
const SHADOW_SIZE = 1024

/**
 * A place with cars in it, drawn. Driving and replays both draw through this, so a replay looks exactly like the run.
 * It knows nothing of rules or physics: it is given where everything is, twice, and draws a moment between the two.
 */
export class GameView {
  readonly scene = new THREE.Scene()
  readonly camera = new THREE.PerspectiveCamera(58, 16 / 9, 0.05, 900)
  readonly cars: RigVisual[]
  /** The graphics chip was taken away (another app wanted it): nothing can be drawn until the page starts again. */
  onLost: (() => void) | null = null
  private readonly sun: THREE.DirectionalLight
  private readonly shadowCatcher: THREE.Mesh<THREE.PlaneGeometry, THREE.ShadowMaterial>
  private readonly patches: Array<THREE.Mesh<THREE.PlaneGeometry, THREE.MeshBasicMaterial>>
  private readonly resizeObserver: ResizeObserver
  private readonly marker = new NextGate()
  private readonly right = new THREE.Vector3()
  private readonly up = new THREE.Vector3()

  private constructor(private readonly canvas: HTMLCanvasElement, private readonly renderer: THREE.WebGLRenderer, private readonly place: PlaceVisual, cars: readonly CarToDraw[]) {
    this.scene.add(place.group)
    this.scene.environment = place.light
    this.scene.environmentIntensity = place.lightStrength

    const shadows = renderer.shadowMap.enabled
    this.sun = new THREE.DirectionalLight(place.sun.colour, place.sun.strength)
    this.sun.castShadow = shadows
    this.sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE)
    Object.assign(this.sun.shadow.camera, { left: -SHADOW_REACH, right: SHADOW_REACH, top: SHADOW_REACH, bottom: -SHADOW_REACH, near: 1, far: 40 })
    this.sun.shadow.bias = -0.0006
    this.sun.shadow.normalBias = 0.01
    this.sun.shadow.radius = 3
    this.scene.add(this.sun, this.sun.target)
    // The floor is a photo and cannot take a shadow, so a clear sheet just above it does. It follows the car.
    this.shadowCatcher = new THREE.Mesh(new THREE.PlaneGeometry(SHADOW_REACH * 3, SHADOW_REACH * 3).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.5, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))
    this.shadowCatcher.receiveShadow = true
    this.shadowCatcher.visible = shadows
    this.scene.add(this.shadowCatcher)

    this.cars = cars.map(({ car, vehicle }) => new RigVisual(car, vehicle))
    this.patches = cars.map(({ vehicle }) => {
      const { width, length } = vehicle.dimensions
      const patch = new THREE.Mesh(new THREE.PlaneGeometry(width * 1.5, length * 1.4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: place.shade, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
      patch.position.y = 0.007
      return patch
    })
    this.scene.add(...this.cars.map(car => car.group), ...this.patches, this.marker.mesh)

    canvas.addEventListener('webglcontextlost', this.lost)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
  }

  static async create(canvas: HTMLCanvasElement, environment: EnvironmentDefinition, cars: readonly CarToDraw[], { lowQuality = false }: GameViewOptions = {}): Promise<GameView> {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lowQuality, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, lowQuality ? 1.25 : 2))
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.shadowMap.enabled = !lowQuality
    renderer.shadowMap.type = THREE.PCFShadowMap
    try {
      const place = await loadPlace(renderer, environment, { lowQuality })
      return new GameView(canvas, renderer, place, cars)
    }
    catch (error) {
      renderer.dispose()
      throw error
    }
  }

  /** Prepare every shader and picture before the first frame, so the start of a run does not stutter. */
  async warmUp() {
    await this.renderer.compileAsync(this.scene, this.camera)
    this.render()
  }

  /** The next moment. Call it once for every step of the simulation. */
  push(frame: WorldFrame) {
    frame.cars.forEach((state, index) => this.cars[index]?.push(state))
    this.place.loose.push(frame.loose)
  }

  /** Put everything between any two moments, in any order: for replays, which jump about in time. */
  pose(from: WorldFrame, to: WorldFrame, alpha: number) {
    // Pieces come off in one tick. There is nothing between whole and broken, so go straight to the later one.
    const same = from.cars.every((car, index) => car.clumps.length === to.cars[index]?.clumps.length)
    this.push(same ? from : to)
    this.push(to)
    this.blend(alpha)
  }

  /** Jump straight to a moment, with nothing to blend from. */
  snap(frame: WorldFrame) {
    this.push(frame)
    this.push(frame)
    this.blend(1)
  }

  /** Move everything to between the last two moments: 0 is the one before, 1 the latest. */
  blend(alpha: number) {
    for (const car of this.cars)
      car.draw(alpha)
    this.place.loose.draw(alpha)
    this.cars.forEach(({ root }, index) => {
      const patch = this.patches[index]!
      patch.position.x = root.position.x
      patch.position.z = root.position.z
      patch.rotation.y = Math.atan2(2 * (root.quaternion.w * root.quaternion.y + root.quaternion.x * root.quaternion.z), 1 - 2 * (root.quaternion.y ** 2 + root.quaternion.x ** 2))
      // Fades as the car leaves the ground.
      patch.material.opacity = 0.75 * Math.max(0, 1 - Math.max(0, root.position.y - 0.35) / 0.8)
    })
  }

  /** Keep the shadow around this point. Moved in whole shadow pixels, or its edges would crawl as the car drives. */
  private lightAround(focus: THREE.Vector3) {
    const { direction } = this.place.sun
    this.right.set(direction.z, 0, -direction.x).normalize()
    this.up.crossVectors(direction, this.right)
    const pixel = SHADOW_REACH * 2 / SHADOW_SIZE
    const [across, along, towards] = [focus.dot(this.right), focus.dot(this.up), focus.dot(direction)]
    const target = this.sun.target.position.set(0, 0, 0)
      .addScaledVector(this.right, Math.round(across / pixel) * pixel)
      .addScaledVector(this.up, Math.round(along / pixel) * pixel)
      .addScaledVector(direction, towards)
    this.sun.position.copy(target).addScaledVector(direction, 20)
    this.shadowCatcher.position.set(focus.x, 0.005, focus.z)
  }

  render(focus: THREE.Vector3 = this.cars[0]!.root.position) {
    this.lightAround(focus)
    this.renderer.render(this.scene, this.camera)
  }

  /** Hang an arrow over where to go next, or take it away. */
  pointTo(place: readonly number[] | null, seconds: number) {
    this.marker.show(place, seconds)
  }

  /** What one frame costs to draw, for the test build's readout. */
  get cost() {
    const { calls, triangles } = this.renderer.info.render
    return { calls, triangles }
  }

  private lost = (event: Event) => {
    event.preventDefault()
    this.onLost?.()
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
    this.canvas.removeEventListener('webglcontextlost', this.lost)
    this.resizeObserver.disconnect()
    for (const car of this.cars)
      car.dispose()
    for (const patch of this.patches) {
      patch.geometry.dispose()
      patch.material.dispose()
    }
    this.marker.dispose()
    this.shadowCatcher.geometry.dispose()
    this.shadowCatcher.material.dispose()
    this.place.dispose()
    this.renderer.dispose()
  }
}
