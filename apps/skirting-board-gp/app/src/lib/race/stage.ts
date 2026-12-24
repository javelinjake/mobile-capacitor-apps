import type { QualityTier, RenderFrame, RenderLoop } from '@ld/game'
import type { BodyId, Patch, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { FieldSnapshot } from './field'
import type { LayoutParts } from './layouts'
import type { Spot } from './scenery'
import type { Fit } from './view'
import { createRenderLoop } from '@ld/game'
import { pointAt, roomOf } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { RIVALS, ROSTER } from '../roster'
import { Fleet } from './cars'
import { fieldPoses } from './field'
import { RaceGrid } from './grid'
import { drawTrace } from './layouts'
import { PALETTE } from './palette'
import { sameSpot, Scenery } from './scenery'
import { disposeTree } from './sketch'
import { drawPatches } from './surfaces'
import { blendFit, dropHeight, frame, revealMix } from './view'

/** The camera looks down 35° and across 45°, from the front right of the room. */
const ELEVATION = (35 * Math.PI) / 180
const AZIMUTH = (45 * Math.PI) / 180
/** Room left round the track when framing it, as a fraction of its size on screen. */
const FRAME_MARGIN = 1.06
const REVEAL_MS = 1100
/** Where the camera stands: any point near the house does, the view is orthographic. */
const LOOK_AT = new THREE.Vector3(1.1, 0, 1.7)
/** Sharp enough on any phone. Fixed for the life of the stage: see `size`. */
const MAX_PIXEL_RATIO = 2
/** How far a turbo starting pushes the camera in, and how fast it settles back. */
const PUNCH = 0.05

/** How the player's own car looks. */
export interface CarLook {
  /** A colour from `PALETTE.paints`. */
  colour: string
  body: BodyId
}

/** A race to draw: where it is, what is on the road, and how far round each car is at a moment on the render clock. */
export interface RaceScene {
  spot: Spot
  patches: readonly Patch[]
  laps: number
  /** The player's car first, then the other three. */
  cars: (now: number) => { laps: number, other: boolean }[]
}

export interface StageOptions {
  track: TrackDimensions
  tier: QualityTier
  look: CarLook
  /** Cuts instead of reveals, and no camera punch or car drops. */
  reducedMotion: boolean
  onStepDown?: (tier: QualityTier, fps: number) => void
  /** The phone took the graphics away, or drawing failed. This stage is finished: dispose of it and build another. */
  onLost?: () => void
}

/** Screen space the HUD and panel cover, in CSS pixels, so the track is framed in what is left. */
export interface StageInsets {
  top: number
  bottom: number
}

interface Reveal {
  fitFrom: Fit
  start: number | null
}

/**
 * The live race: the room, the circuit and the cars, drawn with an orthographic camera into the given canvas. It only
 * draws: the field it is given comes from the rules, and nothing here pays or saves anything.
 *
 * Nothing about the graphics changes while racing, so a phone never has to rebuild them mid-frame: the drawing buffer is resized
 * only when the screen itself changes size (dropping to a lower tier lowers the frame rate, not the resolution),
 * materials are never altered, and the next circuit is built and its shaders compiled well before it is shown.
 */
export class RaceStage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.OrthographicCamera()
  private readonly scenery: Scenery
  /** The team's cars but for the player's own, which is `hero`. Together they are the field. */
  private readonly team: Fleet
  private hero: Fleet
  private readonly rivals: Fleet
  /** An arrow over the player's car on race day. */
  private readonly marker: THREE.Mesh
  private readonly grid: RaceGrid
  private readonly loop: RenderLoop
  private readonly resizeObserver: ResizeObserver
  private current: LayoutParts
  /** Where `current` is. */
  private spot: Spot
  private fit: Fit
  private reveal: Reveal | null = null
  private field: FieldSnapshot | null = null
  /** The race on now, with what it laid on the road. The day-to-day circuit waits in `after`. */
  private race: { scene: RaceScene, patches: THREE.Group, after: Spot } | null = null
  private look: CarLook
  /** The circuit built ahead of time. */
  private coming: Spot | null = null
  /** Render time each car was dropped on, for the ones bought while watching. */
  private readonly dropped = new Map<number, number | null>()
  private insets: StageInsets = { top: 0, bottom: 0 }
  private size = { width: 0, height: 0 }
  private punch = 0
  private reducedMotion: boolean
  private finished = false

  constructor(private readonly canvas: HTMLCanvasElement, private readonly options: StageOptions, spot: Spot) {
    this.reducedMotion = options.reducedMotion
    this.look = options.look
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' })
    this.renderer.setClearColor(PALETTE.background)
    this.renderer.setPixelRatio(Math.min(globalThis.devicePixelRatio || 1, MAX_PIXEL_RATIO))

    this.scene.add(new THREE.HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 2.2))
    const key = new THREE.DirectionalLight(PALETTE.keyLight, 1.4)
    key.position.set(3, 6, 4)
    this.scene.add(key)

    this.scenery = new Scenery(this.scene, options.track)
    this.team = new Fleet(options.track, { numbers: ROSTER.slice(1), liveries: PALETTE.liveries.slice(1), body: 'racer' })
    this.hero = this.buildHero()
    this.rivals = new Fleet(options.track, { numbers: RIVALS.map(rival => rival.number), liveries: PALETTE.rivals, body: 'racer' })
    this.grid = new RaceGrid(options.track, 1 + RIVALS.length)
    const arrow = new THREE.ConeGeometry(0.045, 0.08, 4)
    arrow.rotateX(Math.PI)
    this.marker = new THREE.Mesh(arrow, new THREE.MeshBasicMaterial({ color: PALETTE.accents[1] }))
    this.marker.visible = false
    this.scene.add(this.team.group, this.rivals.group, this.marker)

    const forward = new THREE.Vector3(-Math.cos(ELEVATION) * Math.sin(AZIMUTH), -Math.sin(ELEVATION), -Math.cos(ELEVATION) * Math.cos(AZIMUTH))
    this.camera.position.copy(LOOK_AT).addScaledVector(forward, -20)
    this.camera.lookAt(LOOK_AT)
    this.camera.near = 0.1
    this.camera.far = 60
    this.camera.updateMatrixWorld()

    this.spot = spot
    this.current = this.scenery.layout(spot)
    this.current.mesh.visible = true
    this.scenery.showRoom(spot)
    this.fit = this.fitFor(this.current)

    this.loop = createRenderLoop({
      tier: options.tier,
      render: frame => this.draw(frame),
      onStepDown: options.onStepDown,
    })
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
    this.reducedMotion = reduced
  }

  setInsets(insets: StageInsets) {
    this.insets = insets
    this.refit()
  }

  /** Repaints or rebuilds the player's own car. */
  setLook(look: CarLook) {
    if (look.body !== this.look.body) {
      this.scene.remove(this.hero.group)
      disposeTree(this.hero.group)
      this.look = look
      this.hero = this.buildHero()
    }
    else if (look.colour !== this.look.colour) {
      this.look = look
      this.hero.paint([look.colour])
    }
    this.loop.invalidate()
  }

  private buildHero(): Fleet {
    const hero = new Fleet(this.options.track, { numbers: ROSTER.slice(0, 1), liveries: [this.look.colour], body: this.look.body })
    this.scene.add(hero.group)
    return hero
  }

  /** Builds a circuit and its room ahead of time, hidden, with their shaders, so showing it later costs nothing. */
  prepare(spot: Spot) {
    if (this.finished)
      return
    this.coming = spot
    this.tidy()
    if (this.scenery.has(spot))
      return
    const hide = this.scenery.reveal(spot)
    this.renderer.compile(this.scene, this.camera)
    hide()
  }

  /** Shows a circuit. With `reveal`, the new route draws itself in, the track is laid on it and the camera moves over. */
  show(spot: Spot, reveal = false) {
    if (this.race) {
      this.race.after = spot
      return
    }
    if (sameSpot(spot, this.spot))
      return
    this.endReveal()
    const before = this.fit
    const sameRoom = this.inRoom(spot)
    this.swap(spot)
    if (reveal && !this.reducedMotion) {
      // A new room is a cut, then the track is drawn in it: panning from one room to another would show neither.
      this.reveal = { fitFrom: sameRoom ? before : this.fit, start: null }
      this.showCars(false)
    }
    else {
      this.lay()
    }
    this.tidy()
    this.loop.invalidate()
  }

  /** Puts one circuit in place of another, leaving the new one's track hidden. */
  private swap(spot: Spot) {
    const newRoom = !this.inRoom(spot)
    this.current.mesh.visible = false
    this.current = this.scenery.layout(spot)
    this.spot = spot
    if (newRoom)
      this.scenery.showRoom(spot)
    this.refit()
  }

  /** Whether a circuit is in the room on show now. */
  private inRoom(spot: Spot): boolean {
    return spot.ink === this.spot.ink && roomOf(spot.layout) === roomOf(this.spot.layout)
  }

  /** Lets go of rooms that are neither in view nor coming next. */
  private tidy() {
    this.scenery.keep([this.spot, ...(this.coming ? [this.coming] : []), ...(this.race ? [this.race.after] : [])])
  }

  /** Starts drawing a race instead of the day's running, until `endRace`. */
  startRace(scene: RaceScene) {
    if (this.finished)
      return
    this.endReveal()
    const after = this.race?.after ?? this.spot
    this.clearRace()
    if (!sameSpot(scene.spot, this.spot))
      this.swap(scene.spot)
    this.lay()
    const parts = this.current
    const patches = drawPatches(parts.route, this.options.track, scene.patches)
    parts.patches.visible = false
    this.scene.add(patches)
    this.race = { scene, patches, after }
    this.grid.reset(1 + RIVALS.length)
    this.team.update([])
    this.renderer.compile(this.scene, this.camera)
    this.loop.invalidate()
  }

  /** Back to the day's running. */
  endRace() {
    if (this.finished)
      return
    const after = this.race?.after
    this.clearRace()
    if (after !== undefined)
      this.show(after)
    this.tidy()
    this.loop.invalidate()
  }

  private clearRace() {
    if (!this.race)
      return
    this.scene.remove(this.race.patches)
    disposeTree(this.race.patches)
    this.current.patches.visible = true
    this.race = null
    this.marker.visible = false
    this.rivals.update([])
  }

  setField(field: FieldSnapshot) {
    const before = this.field
    if (before && !this.reducedMotion) {
      // Cars bought while watching drop on from above. Loading a save just puts them on the track.
      for (let slot = before.phases.length; slot < field.phases.length; slot++)
        this.dropped.set(slot, null)
    }
    if (before && before.turbo.leftMs === 0 && field.turbo.leftMs > 0 && !this.reducedMotion && !this.race)
      this.punch = 1
    this.field = field
    this.loop.invalidate()
  }

  /** Where the finish line is on screen, in CSS pixels from the canvas's corner: where a lap's coins rise from. */
  finishLine(): { x: number, y: number } {
    const point = pointAt(this.current.route, 0)
    const seen = new THREE.Vector3(point.x, point.y + 0.3, point.z).project(this.camera)
    return { x: (seen.x + 1) / 2 * this.size.width, y: (1 - seen.y) / 2 * this.size.height }
  }

  fps(): number {
    return this.loop.fps()
  }

  private draw({ now, delta }: RenderFrame) {
    if (this.finished)
      return
    try {
      const blend = this.stepReveal(now)
      const fit = this.reveal ? blendFit(this.reveal.fitFrom, this.fit, blend) : this.fit
      if (this.race)
        this.drawRace(this.race.scene, now, delta)
      else if (this.field)
        this.drawField(now, this.field)
      this.punch = this.punch > 0.01 ? this.punch * Math.exp(-delta / 180) : 0
      frame(this.camera, { ...fit, unitsPerPx: fit.unitsPerPx * (1 - PUNCH * this.punch) }, this.size, this.anchorY())
      this.renderer.render(this.scene, this.camera)
    }
    catch {
      this.lose()
      return
    }
    // Keep drawing while something is moving, even on the `still` tier. The other tiers draw a race by themselves, and
    // asking for every frame of it would undo the limit a slow phone was stepped down to.
    if ((this.race && this.loop.tier() === 'still') || this.reveal || this.punch > 0 || this.dropped.size > 0)
      this.loop.invalidate()
  }

  private drawRace(scene: RaceScene, now: number, delta: number) {
    const { route, other } = this.current
    const cars = scene.cars(now).map(car => ({ route: car.other && other ? other : route, laps: car.laps }))
    const [mine, ...others] = this.grid.place(cars, scene.laps, delta)
    this.hero.update(mine ? [mine] : [])
    this.rivals.update(others)
    this.marker.visible = mine !== undefined
    if (mine)
      this.marker.position.set(mine.x, mine.y + 0.2, mine.z)
  }

  private drawField(now: number, field: FieldSnapshot) {
    const [mine, ...others] = this.posesAt(now, field)
    this.hero.update(mine ? [mine] : [])
    this.team.update(others)
  }

  private posesAt(now: number, field: FieldSnapshot) {
    const poses = fieldPoses(field, now, this.current.route, this.options.track)
    for (const [slot, at] of this.dropped) {
      const started = at ?? now
      const height = dropHeight(now - started)
      const pose = poses[slot]
      if (!pose || (at !== null && height === 0 && now - started > 420)) {
        this.dropped.delete(slot)
        continue
      }
      this.dropped.set(slot, started)
      pose.y += height
    }
    return poses
  }

  /** Moves a reveal on, and returns how far the camera has come from the old circuit to the new. */
  private stepReveal(now: number): number {
    const { reveal } = this
    if (!reveal)
      return 1
    reveal.start ??= now
    const t = (now - reveal.start) / REVEAL_MS
    const mix = revealMix(t)
    if (t >= 1) {
      this.endReveal()
      return 1
    }
    drawTrace(this.current.trace, mix.trace)
    if (mix.laid && !this.current.mesh.visible)
      this.lay()
    return mix.blend
  }

  /** Puts the current circuit's track, and the room it runs into, on show. */
  private lay() {
    this.current.mesh.visible = true
    this.scenery.showRoom(this.spot)
    this.showCars(true)
  }

  private showCars(visible: boolean) {
    this.hero.group.visible = visible
    this.team.group.visible = visible
  }

  private endReveal() {
    if (!this.reveal)
      return
    this.reveal = null
    drawTrace(this.current.trace, 0)
    this.lay()
  }

  /** The row, in CSS pixels, at the centre of the band the HUD and panel leave free. */
  private anchorY(): number {
    const usable = Math.max(1, this.size.height - this.insets.top - this.insets.bottom)
    return this.insets.top + usable / 2
  }

  /** The view that fits a circuit's outline into the free band. */
  private fitFor(parts: LayoutParts): Fit {
    const view = this.camera.matrixWorldInverse
    const box = new THREE.Box3()
    const seen = new THREE.Vector3()
    for (const point of parts.outline)
      box.expandByPoint(seen.copy(point).applyMatrix4(view))
    const usable = Math.max(1, this.size.height - this.insets.top - this.insets.bottom)
    const { min, max } = box
    return {
      midX: (min.x + max.x) / 2,
      midY: (min.y + max.y) / 2,
      unitsPerPx: Math.max((max.x - min.x) * FRAME_MARGIN / Math.max(1, this.size.width), (max.y - min.y) * FRAME_MARGIN / usable),
    }
  }

  private refit() {
    this.fit = this.fitFor(this.current)
    this.loop.invalidate()
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    if (width === this.size.width && height === this.size.height)
      return
    this.size = { width, height }
    this.renderer.setSize(width, height, false)
    this.refit()
  }

  private onContextLost = (event: Event) => {
    event.preventDefault()
    this.lose()
  }

  private lose() {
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
    disposeTree(this.scene)
    this.renderer.dispose()
  }
}
