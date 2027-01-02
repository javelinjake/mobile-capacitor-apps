import type { CrewId, SiteId } from '@ld/down-tools-core'
import type { QualityTier, RenderFrame, RenderLoop } from '@ld/game'
import type { FloorSpot } from './floor'
import type { SceneAssets } from './load'
import { createRenderLoop } from '@ld/game'
import * as THREE from 'three'
import { Above } from './above'
import { Finds } from './buried'
import { Crew } from './crew'
import { Debris } from './debris'
import { Dressing } from './dressing'
import { Floor } from './floor'
import { groundMaterial, groundUniforms, strataPicture } from './ground-shader'
import { COURSE, DAVES, HIS_REACH, HIS_SPOT, topOf } from './layout'
import { Lift } from './lift'
import { Lights } from './lights'
import { createMood, roomToReflect, toyMaterial } from './materials'
import { PALETTE } from './palette'
import { approach, ease, Kit, Man } from './people'
import { PlacesScene } from './places'
import { Stones } from './stones'
import { STRATA, stratumAt } from './strata'
import { View } from './view'
import { buildWalls, placeWalls } from './walls'

const MAX_PIXEL_RATIO = 2
/** Seconds that a hole takes to fill in. */
const FILL_SECONDS = 2.2
/** He goes back to working his way round this long after the last tap. */
const WANDERS_AFTER = 1.4

/** What the stage draws: where the digging has got to and who is doing it. It comes from the rules, four times a second. */
export interface SceneState {
  site: SiteId
  /** Goes up when the hole is filled in and another is started. */
  hole: number
  course: number
  /** How much of the course being dug is gone, from 0 to 1. */
  share: number
  /** Courses to the other side. */
  last: number
  tool: number
  crew: readonly CrewId[]
  daveCourse: number
  daveTool: number
  /** How many times as fast as usual everybody is going. */
  pace: number
  /** What is buried in a course. */
  findAt: (course: number) => string | null
}

export interface StageOptions {
  pieces: number
  tier: QualityTier
  reducedMotion: boolean
  onStepDown?: (tier: QualityTier, fps: number) => void
  /** The phone took the graphics away, or drawing failed. This stage is finished: build another. */
  onLost?: () => void
  /** A full bucket has set off. */
  onBucket?: () => void
}

/** Who can be found on the screen. */
export type Who = 'you' | 'dave' | 'bucket' | 'find' | CrewId

/**
 * The hole, drawn with three.js. It only draws: what it is told comes from the rules, and nothing here digs, pays or
 * saves anything. Nothing about the graphics is made again while it runs, so a phone never has to stop and do it.
 */
export class Stage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly view = new View()
  private readonly lights: Lights
  private readonly mood = createMood()
  private readonly toy: THREE.MeshStandardMaterial
  private readonly ground: ReturnType<typeof groundUniforms>
  private readonly walls: THREE.Mesh
  private readonly floor: Floor
  private readonly stones: Stones
  private readonly dressing: Dressing
  private readonly finds: Finds
  private readonly places: PlacesScene
  private readonly above: Above
  private readonly lift: Lift
  private readonly crew: Crew
  private readonly debris: Debris
  private readonly you: Man
  private readonly dave: Man
  private readonly loop: RenderLoop
  private readonly resizeObserver: ResizeObserver
  private size = { width: 0, height: 0 }
  private state: SceneState | null = null
  /** How many courses down the picture is: follows the rules smoothly. */
  private shown = 0
  private filling: { from: number, to: number, left: number } | null = null
  private daveY = 0
  private daveShown = 0
  private aim = { x: HIS_SPOT.x, z: HIS_SPOT.z }
  private sinceTap = 99
  private drawnCourse = -1
  private strata: SiteId | null = null
  private clock = 0
  private finished = false
  private readonly muck = { main: new THREE.Color(), other: new THREE.Color(), bits: new THREE.Color() }

  constructor(private readonly canvas: HTMLCanvasElement, private readonly options: StageOptions, { models, earth, face }: SceneAssets) {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' })
    this.renderer = renderer
    renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO))
    renderer.setClearColor(PALETTE.background)
    renderer.toneMapping = THREE.NeutralToneMapping
    renderer.toneMappingExposure = 1.02
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.environment = roomToReflect(renderer)

    this.toy = toyMaterial(this.mood)
    this.ground = groundUniforms(earth, face)
    this.walls = new THREE.Mesh(buildWalls(), groundMaterial(this.ground, this.mood))
    this.walls.receiveShadow = true
    this.walls.frustumCulled = false
    this.floor = new Floor(options.pieces, this.ground, this.mood)
    this.stones = new Stones(models, this.toy, this.floor)
    this.dressing = new Dressing(models, this.toy)
    this.finds = new Finds(models, this.toy)
    this.places = new PlacesScene(models, this.toy, this.ground)
    this.above = new Above(models, this.toy)
    this.lift = new Lift(models, this.toy)
    this.crew = new Crew(models, this.toy, this.floor)
    this.debris = new Debris(models, this.toy)
    const kit = new Kit(models, this.toy)
    this.you = new Man(models, kit, 'you')
    this.dave = new Man(models, kit, 'dave')
    this.you.group.position.set(HIS_SPOT.x, 0, HIS_SPOT.z)
    this.dave.group.position.set((DAVES.left + DAVES.right) / 2 - 0.02, 0, -0.82)
    this.dave.group.scale.setScalar(0.94)
    this.lights = new Lights(this.scene, this.mood)
    this.scene.add(this.walls, this.lights.group, ...[this.floor, this.stones, this.dressing, this.finds, this.places, this.above, this.lift, this.crew, this.debris, this.you, this.dave].map(each => each.group))

    this.loop = createRenderLoop({ tier: options.tier, render: frame => this.draw(frame), onStepDown: options.onStepDown })
    canvas.addEventListener('webglcontextlost', this.onContextLost)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
  }

  start() {
    if (!this.finished)
      this.loop.start()
  }

  stop() {
    this.loop.stop()
  }

  setTier(tier: QualityTier) {
    if (tier !== this.loop.tier())
      this.loop.setTier(tier)
  }

  setReducedMotion(reduced: boolean) {
    this.options.reducedMotion = reduced
  }

  fps(): number {
    return this.loop.fps()
  }

  set(state: SceneState) {
    const before = this.state
    this.state = state
    const now = state.course + state.share
    if (!before) {
      this.shown = now
      this.daveShown = state.daveCourse
      this.daveY = topOf(state.daveCourse)
      this.view.jumpTo(topOf(state.course))
    }
    else if (before.hole !== state.hole || now < this.shown - 1.5) {
      this.filling = { from: this.shown, to: now, left: this.options.reducedMotion ? 0.01 : FILL_SECONDS }
    }
    if (this.strata !== state.site) {
      this.strata = state.site
      this.ground.uStrata.value.dispose()
      this.ground.uStrata.value = strataPicture(STRATA[state.site])
      this.drawnCourse = -1
    }
    this.crew.set(state.crew, topOf(state.course), !before)
    this.you.setTool(state.tool)
    this.dave.setTool(state.daveTool)
    this.loop.invalidate()
  }

  /** A tap on the picture, in pixels from its corner: he goes there and hits it. */
  tap(x: number, y: number, lump: boolean) {
    const ray = new THREE.Raycaster()
    ray.setFromCamera(new THREE.Vector2(x / this.size.width * 2 - 1, 1 - y / this.size.height * 2), this.view.camera)
    const floorY = topOf(Math.floor(this.shown))
    const at = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -floorY), new THREE.Vector3()) ?? new THREE.Vector3()
    if (at.x > DAVES.left)
      this.dave.cheer(0.5)
    this.aim = {
      x: THREE.MathUtils.clamp(at.x, HIS_REACH.left, HIS_REACH.right),
      z: THREE.MathUtils.clamp(at.z, HIS_REACH.far, HIS_REACH.near) - 0.0,
    }
    this.sinceTap = 0
    this.you.strike()
    this.burst(new THREE.Vector3(this.aim.x, floorY, Math.min(-0.15, this.aim.z + 0.42)), lump ? 2.2 : 1)
    if (lump) {
      this.debris.throwUp('coin', new THREE.Vector3(this.aim.x, floorY + 0.1, this.aim.z + 0.42), { count: 7, size: 0.2, speed: 1.35, floor: floorY - COURSE })
      this.view.shake(0.1)
    }
    this.view.push(lump ? 0.02 : 0.005)
  }

  /** Something has been dug up. */
  find(course: number, find: string) {
    this.finds.dugUp(course, find)
    this.you.cheer(1.6)
    const floorY = topOf(course)
    this.debris.throwUp('coin', new THREE.Vector3(0.1, floorY + 0.4, 0.1), { count: 10, size: 0.19, speed: 1.3, floor: floorY - COURSE })
    this.debris.puff(new THREE.Vector3(0.1, floorY + 0.7, 0.2), new THREE.Color(PALETTE.spark), { count: 10, size: 0.35, spread: 1.3, rise: 0.9, bright: 1 })
  }

  overtook() {
    this.you.cheer(1.6)
    this.you.glance(0.7)
  }

  /** Where somebody is, in pixels from the corner of the picture, or null when they are out of it. */
  where(who: Who): { x: number, y: number } | null {
    const floorY = topOf(Math.floor(this.shown))
    const at = who === 'you'
      ? this.you.group.position.clone().setY(this.you.group.position.y + 1.7)
      : who === 'dave'
        ? this.dave.group.position.clone().setY(this.daveY + 1.55)
        : who === 'bucket'
          ? this.lift.where()
          : who === 'find' ? this.finds.where(floorY) : this.crew.where(who)?.add(new THREE.Vector3(0, 1.2, 0))
    if (!at)
      return null
    at.project(this.view.camera)
    return { x: (at.x + 1) / 2 * this.size.width, y: (1 - at.y) / 2 * this.size.height }
  }

  /** Lumps, stones and dust where the ground is hit. */
  private burst(at: THREE.Vector3, much = 1) {
    const floor = at.y - COURSE
    const { main, other, bits } = this.muck
    const shapes = ['clod0', 'clod1', 'clod2'] as const
    const shape = shapes[Math.floor(this.clock * 7) % 3]!
    this.debris.throwUp(shape, at, { count: Math.round(2 * much), colour: main, size: 0.045 * Math.sqrt(much), floor })
    this.debris.throwUp(shapes[Math.floor(this.clock * 5) % 3]!, at, { count: Math.round(much), colour: other, size: 0.06 * Math.sqrt(much), floor })
    this.debris.throwUp('stone0', at, { count: 1, colour: bits, size: 0.03, speed: 1.15, floor })
    this.debris.puff(at, bits, { count: Math.round(2 * much), size: 0.42 })
    if (stratumAt(this.state!.site, Math.floor(this.shown)).glow > 0.3)
      this.debris.puff(at, new THREE.Color(PALETTE.spark), { count: 3, size: 0.1, rise: 1.6, spread: 1, bright: 1, seconds: 0.5 })
  }

  private readonly broke = ({ x, z, course }: FloorSpot) => {
    const at = new THREE.Vector3(x, topOf(course) - 0.05, z)
    this.burst(at, 1.25)
  }

  private draw({ delta }: RenderFrame) {
    if (this.finished || !this.state || this.size.height === 0)
      return
    const { state } = this
    const seconds = Math.min(0.1, delta / 1000)
    this.clock += seconds
    const now = this.clock
    this.step(state, seconds)

    const course = Math.min(state.last - 1, Math.floor(this.shown))
    const share = state.course >= state.last ? 0.999 : this.shown - course
    const calm = this.filling !== null
    this.floor.set(course, share, calm ? () => {} : this.broke)
    const floorY = topOf(course)
    this.daveShown = approach(this.daveShown, state.daveCourse, seconds, 2.4)
    this.daveY = topOf(this.daveShown)
    const daveFloor = topOf(Math.round(this.daveShown))

    const { uFloor, uDaves, uDay, uTime } = this.ground
    uFloor.value = floorY
    uDaves.value = Math.max(daveFloor, topOf(state.last))
    uDay.value = Lights.dayAt(floorY)
    uTime.value = now
    placeWalls(this.walls, floorY)
    this.redress(state, course, daveFloor)

    this.movePeople(state, seconds, now, floorY)
    this.places.update(now)
    this.finds.update(seconds, now, floorY)
    if (this.lift.update(seconds, now, state.pace, course))
      this.options.onBucket?.()
    this.debris.update(seconds)
    this.view.update(seconds, now, floorY - share * COURSE * 0.8, this.options.reducedMotion)
    this.lights.update(state.site, floorY, this.you.group.position.clone().setY(this.you.group.position.y + 1.3), stratumAt(state.site, course).glow)
    this.above.show(state.site, this.view.camera.position.y, course > state.last - 30, seconds)
    try {
      this.renderer.render(this.scene, this.view.camera)
    }
    catch {
      this.onContextLost()
    }
  }

  /** Brings the picture down after the rules, or back up while a hole is filled in. */
  private step(state: SceneState, seconds: number) {
    const target = state.course + state.share
    if (this.filling) {
      this.filling.left -= seconds
      const t = ease(Math.min(1, 1 - Math.max(0, this.filling.left) / FILL_SECONDS))
      this.shown = THREE.MathUtils.lerp(this.filling.from, this.filling.to, t)
      this.view.jumpTo(topOf(this.shown))
      if (this.filling.left <= 0) {
        this.filling = null
        this.shown = target
        this.drawnCourse = -1
      }
      return
    }
    // Far behind, after time away, there is nothing to watch on the way.
    if (target - this.shown > 30)
      this.shown = target - 12
    this.shown = Math.min(target, approach(this.shown, target, seconds, 8) + 1e-5)
  }

  /** What only changes with a new course. */
  private redress(state: SceneState, course: number, daveFloor: number) {
    const daves = Math.round(-daveFloor / COURSE)
    const fresh = course !== this.drawnCourse
    if (fresh) {
      const { main, other, bits } = stratumAt(state.site, course)
      this.muck.main.set(main)
      this.muck.other.set(other)
      this.muck.bits.set(bits)
      this.lift.setMuck(this.muck.main)
      this.places.show(state.site, topOf(course))
      this.dressing.show(course, (top, bottom) => this.places.clear(state.site, top, bottom))
    }
    if (fresh || this.clock % 1 < 0.02)
      this.finds.show(course, state.last, state.findAt)
    this.stones.show(state.site, course, daves)
    this.drawnCourse = course
  }

  private movePeople(state: SceneState, seconds: number, now: number, floorY: number) {
    this.sinceTap += seconds
    if (this.sinceTap > WANDERS_AFTER) {
      const next = this.floor.slabs[this.floor.next()]
      const far = this.crew.has('auger') || this.crew.has('pile') ? HIS_REACH.far : -2.2
      if (next)
        this.aim = { x: THREE.MathUtils.clamp(next.x, HIS_REACH.left, HIS_REACH.right), z: THREE.MathUtils.clamp(next.z - 0.42, far, HIS_REACH.near) }
      this.you.glance(0)
    }
    const { position } = this.you.group
    const quick = this.sinceTap < 0.6 ? 14 : 4
    position.x = approach(position.x, this.aim.x, seconds, quick)
    position.z = approach(position.z, this.aim.z, seconds, quick)
    position.y = approach(position.y, this.floor.height(position.x, position.z), seconds, 15)
    this.floor.aimAt(position.x, position.z + 0.42)
    this.you.group.rotation.y = approach(this.you.group.rotation.y, (0.5 - position.x) * 0.12, seconds, 5)
    if (this.you.update(seconds, now, Math.min(3, state.pace)))
      this.burst(new THREE.Vector3(position.x, position.y, position.z + 0.45), 0.6)

    this.dave.group.position.y = this.daveY
    this.dave.group.rotation.y = -0.18
    if (this.dave.update(seconds, now, 0.8) && Math.abs(this.daveY - floorY) < 5)
      this.debris.puff(new THREE.Vector3(this.dave.group.position.x, this.daveY + 0.05, -0.4), this.muck.bits, { count: 1, size: 0.3 })

    this.crew.update(seconds, now, state.pace, floorY, (id, at) => {
      if (id === 'laser') {
        this.debris.puff(at, new THREE.Color(PALETTE.beam), { count: 2, size: 0.18, rise: 0.9, spread: 0.6, bright: 1, seconds: 0.4 })
        return
      }
      const heavy = id === 'pile' || id === 'maureen' || id === 'digger'
      this.debris.puff(at, this.muck.bits, { count: heavy ? 3 : 1, size: heavy ? 0.55 : 0.32 })
      this.debris.throwUp('clod1', at, { count: 1, colour: this.muck.main, size: heavy ? 0.06 : 0.035, speed: 0.8, floor: at.y - 0.05 })
      if (id === 'pile')
        this.view.shake(0.03)
    })
  }

  private resize() {
    const box = (this.canvas.parentElement ?? this.canvas).getBoundingClientRect()
    const [width, height] = [Math.round(box.width), Math.round(box.height)]
    if (!width || !height || (width === this.size.width && height === this.size.height))
      return
    this.size = { width, height }
    this.renderer.setSize(width, height, false)
    this.view.fit(width, height)
    this.debris.setScale(this.view.pixels(height) * this.renderer.getPixelRatio())
    this.loop.invalidate()
  }

  private readonly onContextLost = (event?: Event) => {
    event?.preventDefault()
    if (this.finished)
      return
    this.finished = true
    this.loop.stop()
    this.options.onLost?.()
  }

  dispose() {
    this.finished = true
    this.loop.stop()
    this.resizeObserver.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    for (const each of [this.floor, this.stones, this.places, this.above, this.lift, this.debris, this.lights])
      each.dispose()
    this.walls.geometry.dispose();
    (this.walls.material as THREE.Material).dispose()
    this.toy.dispose()
    this.scene.environment?.dispose()
    this.ground.uStrata.value.dispose()
    this.renderer.dispose()
  }
}

/** Whether this phone can draw it at all. */
export function canDraw(): boolean {
  try {
    return document.createElement('canvas').getContext('webgl2') !== null
  }
  catch {
    return false
  }
}
