import type { QualityTier, RenderFrame, RenderLoop } from '@ld/game'
import type { House, LayoutId, TrackDimensions } from '@ld/skirting-board-gp-core'
import type { CarPose } from './cars'
import type { FieldSnapshot } from './field'
import type { LayoutParts } from './layouts'
import type { RoomDrawing } from './room'
import type { Fit } from './view'
import { createRenderLoop } from '@ld/game'
import * as THREE from 'three'
import { Fleet } from './cars'
import { fieldPoses } from './field'
import { buildLayout, drawTrace, signSprite } from './layouts'
import { PALETTE } from './palette'
import { drawRoom } from './room'
import { disposeTree } from './sketch'
import { attachGestures, blendFit, CameraView, revealMix } from './view'

/** The camera looks down 35° and across 45°, from the front right of the room. */
const ELEVATION = (35 * Math.PI) / 180
const AZIMUTH = (45 * Math.PI) / 180
/** Room left round the track when framing it, as a fraction of its size on screen. */
const FRAME_MARGIN = 1.06
/** The blueprint drawing reveal when a room opens (spec: 0.8 s). */
const REVEAL_MS = 800
/** Where the camera stands: any point near the house does, the view is orthographic. */
const LOOK_AT = new THREE.Vector3(1.1, 0, 1.7)

export interface StageOptions {
  house: House
  track: TrackDimensions
  tier: QualityTier
  /** Cuts instead of reveals and blends, and a followed car is tracked without easing. */
  reducedMotion: boolean
  onStepDown?: (tier: QualityTier, fps: number) => void
  /** The car the camera follows changed: a tap on a car, a drag, or Home. */
  onFollow?: (slot: number | null) => void
}

/** Screen space the HUD and dock cover, in CSS pixels, so the track is framed in what is left. */
export interface StageInsets {
  top: number
  bottom: number
}

interface Reveal {
  from: LayoutParts | null
  fitFrom: Fit
  hallFrom: number
  hallTo: number
  start: number | null
}

/**
 * The live race: the room, the track for the current layout and the cars, drawn with an orthographic camera into the
 * given canvas. It only draws: the field it is given comes from the rules, and nothing here pays or saves anything.
 */
export class RaceStage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.OrthographicCamera()
  private readonly raycaster = new THREE.Raycaster()
  private readonly room: RoomDrawing
  private readonly fleet: Fleet
  private readonly layouts = new Map<LayoutId, LayoutParts>()
  private readonly loop: RenderLoop
  private readonly resizeObserver: ResizeObserver
  private readonly detachGestures: () => void
  private readonly view = new CameraView()
  private current: LayoutParts
  private fit: Fit
  private reveal: Reveal | null = null
  private hall = 0
  private field: FieldSnapshot | null = null
  private poses: CarPose[] = []
  private insets: StageInsets = { top: 0, bottom: 0 }
  private size = { width: 1, height: 1 }
  private sign: THREE.Sprite | null = null
  private signText: string | null = null
  private reducedMotion: boolean

  constructor(private readonly canvas: HTMLCanvasElement, private readonly options: StageOptions) {
    this.reducedMotion = options.reducedMotion
    this.view.snap = options.reducedMotion
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'default' })
    this.renderer.setClearColor(PALETTE.background)
    this.applyTier(options.tier)

    this.scene.add(new THREE.HemisphereLight(PALETTE.skyLight, PALETTE.groundLight, 2.2))
    const key = new THREE.DirectionalLight(PALETTE.keyLight, 1.4)
    key.position.set(3, 6, 4)
    this.scene.add(key)

    this.room = drawRoom(options.house)
    this.scene.add(this.room.group)
    this.fleet = new Fleet(options.track)
    this.scene.add(this.fleet.group)

    const forward = new THREE.Vector3(-Math.cos(ELEVATION) * Math.sin(AZIMUTH), -Math.sin(ELEVATION), -Math.cos(ELEVATION) * Math.cos(AZIMUTH))
    this.camera.position.copy(LOOK_AT).addScaledVector(forward, -20)
    this.camera.lookAt(LOOK_AT)
    this.camera.near = 0.1
    this.camera.far = 60
    this.camera.updateMatrixWorld()

    this.current = this.parts('bedroom')
    this.current.mesh.visible = true
    this.fit = this.fitFor(this.current)

    this.loop = createRenderLoop({
      tier: options.tier,
      render: frame => this.draw(frame),
      onStepDown: (tier, fps) => {
        this.applyTier(tier)
        options.onStepDown?.(tier, fps)
      },
    })

    this.detachGestures = attachGestures(canvas, {
      tap: (x, y) => this.tap(x, y),
      drag: (dx, dy) => this.gesture(() => this.view.drag(dx, dy, this.fit)),
      pinch: (factor, x, y) => this.gesture(() => this.view.pinch(factor, x - this.size.width / 2, y - this.anchorY(), this.fit)),
    })
    canvas.addEventListener('webglcontextlost', this.onContextLost)
    canvas.addEventListener('webglcontextrestored', this.onContextRestored)
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
  }

  start() {
    this.loop.start()
  }

  stop() {
    this.loop.stop()
  }

  setTier(tier: QualityTier) {
    this.applyTier(tier)
    this.loop.setTier(tier)
    this.resize()
  }

  setReducedMotion(reduced: boolean) {
    this.reducedMotion = reduced
    this.view.snap = reduced
  }

  setInsets(insets: StageInsets) {
    this.insets = insets
    this.refit()
  }

  /** Shows a layout's track. With `reveal`, the new route draws itself in over 0.8 s and the camera blends to it. */
  showLayout(id: LayoutId, reveal = false) {
    const next = this.parts(id)
    if (next === this.current)
      return
    const from = this.current
    this.current = next
    const hallTo = id === 'hallway' ? 1 : 0
    if (reveal && !this.reducedMotion) {
      this.reveal = { from, fitFrom: this.fit, hallFrom: this.hall, hallTo, start: null }
      next.mesh.visible = true
      next.fade(0)
    }
    else {
      this.finishReveal(from)
      this.hall = hallTo
      this.room.setHallway(hallTo)
    }
    this.refit()
  }

  setField(field: FieldSnapshot) {
    this.field = field
    if (this.view.follow !== null && this.view.follow >= field.phases.length)
      this.follow(null)
    this.loop.invalidate()
  }

  /** A sign on the hallway wall for the next room this build does not draw; null takes it down. */
  setSign(text: string | null) {
    if (text === this.signText)
      return
    this.signText = text
    if (this.sign) {
      this.scene.remove(this.sign)
      disposeTree(this.sign)
      this.sign = null
    }
    if (text) {
      this.sign = signSprite(text)
      this.scene.add(this.sign)
    }
    this.loop.invalidate()
  }

  /** The car the camera follows, or null in the room view. */
  following(): number | null {
    return this.view.follow
  }

  /** Follows a car, or with null goes back to the room view (and its home framing). */
  follow(slot: number | null) {
    if (slot === null)
      this.view.home()
    else
      this.view.startFollowing(slot)
    this.options.onFollow?.(slot)
    this.loop.invalidate()
  }

  fps(): number {
    return this.loop.fps()
  }

  private parts(id: LayoutId): LayoutParts {
    let parts = this.layouts.get(id)
    if (!parts) {
      parts = buildLayout(id, this.options.house, this.options.track)
      parts.mesh.visible = false
      this.scene.add(parts.mesh, parts.trace)
      this.layouts.set(id, parts)
    }
    return parts
  }

  private tap(x: number, y: number) {
    this.raycaster.setFromCamera(new THREE.Vector2((x / this.size.width) * 2 - 1, 1 - (y / this.size.height) * 2), this.camera)
    const slot = this.fleet.pick(this.raycaster)
    if (slot !== null)
      this.follow(slot === this.view.follow ? null : slot)
  }

  private gesture(change: () => void) {
    const following = this.view.follow
    change()
    if (following !== null && this.view.follow === null)
      this.options.onFollow?.(null)
    this.loop.invalidate()
  }

  private draw({ now, delta }: RenderFrame) {
    let moving = this.stepReveal(now)
    const fit = this.reveal ? this.blendedFit(now) : this.fit
    if (this.field) {
      this.poses = fieldPoses(this.field, now, this.current.route, this.options.track, this.current.pit)
      this.fleet.update(this.poses)
    }
    const followed = this.view.follow === null ? undefined : this.poses[this.view.follow]
    if (followed) {
      const seen = new THREE.Vector3(followed.x, followed.y, followed.z).applyMatrix4(this.camera.matrixWorldInverse)
      this.view.aim(seen.x - fit.midX, seen.y - fit.midY)
    }
    moving = this.view.step(delta / 1000) || moving
    this.view.apply(this.camera, fit, this.size, this.anchorY())
    this.renderer.render(this.scene, this.camera)
    // Keep drawing while the camera or a reveal is moving, even on the `still` tier.
    if (moving || followed)
      this.loop.invalidate()
  }

  /** Advances a reveal: old track fades, the new route traces itself in, then its track fades up. */
  private stepReveal(now: number): boolean {
    const reveal = this.reveal
    if (!reveal)
      return false
    reveal.start ??= now
    const t = Math.min(1, (now - reveal.start) / REVEAL_MS)
    const mix = revealMix(t)
    reveal.from?.fade(mix.old)
    drawTrace(this.current.trace, mix.trace, mix.traceOpacity)
    this.current.fade(mix.track)
    this.hall = reveal.hallFrom + (reveal.hallTo - reveal.hallFrom) * mix.blend
    this.room.setHallway(this.hall)
    if (t >= 1)
      this.finishReveal(reveal.from)
    return true
  }

  private blendedFit(now: number): Fit {
    const reveal = this.reveal!
    const t = reveal.start === null ? 0 : Math.min(1, (now - reveal.start) / REVEAL_MS)
    return blendFit(reveal.fitFrom, this.fit, revealMix(t).blend)
  }

  private finishReveal(from: LayoutParts | null) {
    if (from && from !== this.current) {
      from.fade(1)
      from.mesh.visible = false
      drawTrace(from.trace, 0, 0)
    }
    this.current.fade(1)
    this.current.mesh.visible = true
    drawTrace(this.current.trace, 0, 0)
    this.reveal = null
  }

  private applyTier(tier: QualityTier) {
    const ratio = globalThis.devicePixelRatio || 1
    this.renderer.setPixelRatio(Math.min(ratio, tier === 'smooth' ? 2.5 : tier === 'standard' ? 2 : 1.5))
  }

  /** The row, in CSS pixels, at the centre of the band the HUD and dock leave free. */
  private anchorY(): number {
    const usable = Math.max(1, this.size.height - this.insets.top - this.insets.bottom)
    return this.insets.top + usable / 2
  }

  /** The room fit for a layout: its track's outline, as seen from the camera, fitted into the free band. */
  private fitFor(parts: LayoutParts): Fit {
    const view = this.camera.matrixWorldInverse
    const seen = new THREE.Vector3()
    let left = Number.POSITIVE_INFINITY
    let right = Number.NEGATIVE_INFINITY
    let bottom = Number.POSITIVE_INFINITY
    let top = Number.NEGATIVE_INFINITY
    for (const point of parts.outline) {
      seen.copy(point).applyMatrix4(view)
      left = Math.min(left, seen.x)
      right = Math.max(right, seen.x)
      bottom = Math.min(bottom, seen.y)
      top = Math.max(top, seen.y)
    }
    const usable = Math.max(1, this.size.height - this.insets.top - this.insets.bottom)
    const unitsPerPx = Math.max((right - left) * FRAME_MARGIN / this.size.width, (top - bottom) * FRAME_MARGIN / usable)
    return { midX: (left + right) / 2, midY: (top + bottom) / 2, halfX: (right - left) / 2, halfY: (top - bottom) / 2, unitsPerPx }
  }

  private refit() {
    this.fit = this.fitFor(this.current)
    this.loop.invalidate()
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    this.size = { width: Math.max(1, parent.clientWidth), height: Math.max(1, parent.clientHeight) }
    this.renderer.setSize(this.size.width, this.size.height, false)
    this.refit()
  }

  private onContextLost = (event: Event) => {
    event.preventDefault()
    this.loop.stop()
  }

  private onContextRestored = () => {
    this.resize()
    this.loop.start()
  }

  dispose() {
    this.loop.stop()
    this.detachGestures()
    this.resizeObserver.disconnect()
    this.canvas.removeEventListener('webglcontextlost', this.onContextLost)
    this.canvas.removeEventListener('webglcontextrestored', this.onContextRestored)
    disposeTree(this.scene)
    this.renderer.dispose()
  }
}
