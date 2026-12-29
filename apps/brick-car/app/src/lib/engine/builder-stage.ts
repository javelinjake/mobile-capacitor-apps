import type { CarDocument, DefinitionLookup, PartDefinition, PlacementCandidate } from '@ld/brick-car-core'
import type { LineSegments2 } from 'three/addons/lines/LineSegments2.js'
import type { ScreenDirection } from './aim'
import type { Insets, ViewPreset } from './builder-camera'
import { getDefinition, nearestPlacement, nudgePlacement } from '@ld/brick-car-core'
import * as THREE from 'three'
import { contactMetres, nearestOnScreen, nearestToRay, studStep, toStuds } from './aim'
import { BuilderCamera } from './builder-camera'
import { buildAxleRings, buildBaseplate, buildForwardArrow, buildGhost, buildHighlightLines, buildPickProxies, disposeMeshGeometries } from './builder-overlays'
import { buildStaticCar } from './static-car'
import { studioEnvironment } from './studio-light'

export type { ViewPreset }

export interface Highlights {
  selected: readonly string[]
  loose: readonly string[]
  warning: readonly string[]
}

export interface PlacementView {
  definition: PartDefinition
  colour: string
  /** The spots on the side being offered (on top, underneath, or free axle ends). */
  candidates: readonly PlacementCandidate[]
  /** The spot showing, or -1 while none is. */
  focus: number
  /** The matching piece on the other side, when a pair is going down. */
  pair: { definition: PartDefinition, candidate: PlacementCandidate } | null
}

/** How far above a fingertip the piece rides while it is dragged, so the finger does not hide it. */
const FINGER_LIFT = 52
/** A finger this near a wheel's ring (pixels) is on it. */
const RING_REACH = 64
/** A finger beside the car still counts when it is this near a spot (metres of the model). */
const BESIDE_REACH = 0.32
const TAP_SLOP = 8
const TAP_MS = 500

type Gesture = { kind: 'orbit' } | { kind: 'aim', lift: number }

/**
 * The editor's 3D view. With no piece chosen, a tap selects and a drag turns the car. With a piece chosen, the piece
 * itself shows on the car: touch the car and it jumps to the nearest place it fits; slide and it follows. Dragging
 * beside the car still turns it. Drawn only when something changed: nothing runs while you think.
 */
export class BuilderStage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly view = new BuilderCamera()
  private readonly raycaster = new THREE.Raycaster()
  private readonly content = new THREE.Group()
  private readonly highlights = new THREE.Group()
  private readonly placing = new THREE.Group()
  private readonly proxies = new THREE.Group()
  private readonly bench = new THREE.Group()
  private readonly lookup: DefinitionLookup = getDefinition
  private readonly resizeObserver: ResizeObserver
  private readonly pointers = new Map<number, { x: number, y: number }>()
  private carDispose: (() => void) | null = null
  private ghostDispose: Array<() => void> = []
  private ghostBoxes: THREE.Mesh[] = []
  private arrow: THREE.Group | null = null
  private showArrow = false
  private placement: PlacementView | null = null
  private spots: THREE.Vector3[] = []
  private raf = 0
  private dirty = true
  private forward: readonly [number, number] = [0, -1]
  private bounds = new THREE.Box3()
  private press: { x: number, y: number, at: number, gesture: Gesture } | null = null
  private moved = false
  private pinch = 0

  /** A piece was tapped, or nothing was (null). Only while no piece is being placed. */
  onSelect: ((id: string | null) => void) | null = null
  /** A finger is asking for this spot. */
  onAim: ((index: number) => void) | null = null
  /** The piece being placed was tapped: put it there. */
  onConfirm: (() => void) | null = null

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.renderer.shadowMap.enabled = true
    this.renderer.shadowMap.type = THREE.PCFShadowMap
    this.scene.environment = studioEnvironment(this.renderer)
    this.scene.environmentIntensity = 0.9
    const sun = new THREE.DirectionalLight('#fff6e6', 1.5)
    sun.position.set(2.5, 5, 2)
    sun.castShadow = true
    sun.shadow.mapSize.set(1024, 1024)
    sun.shadow.radius = 5
    sun.shadow.bias = -0.0006
    sun.shadow.normalBias = 0.012
    this.scene.add(sun, sun.target, this.content, this.highlights, this.placing, this.proxies, this.bench)
    this.sun = sun

    canvas.style.touchAction = 'none'
    canvas.addEventListener('pointerdown', this.onDown)
    canvas.addEventListener('pointermove', this.onMove)
    canvas.addEventListener('pointerup', this.onUp)
    canvas.addEventListener('pointercancel', this.onCancel)
    canvas.addEventListener('wheel', this.onWheel, { passive: false })
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(canvas.parentElement ?? canvas)
    this.resize()
    this.loop()
  }

  private readonly sun: THREE.DirectionalLight

  setCar(car: Pick<CarDocument, 'instances' | 'forward'>, fit = false) {
    this.forward = car.forward
    this.carDispose?.()
    this.content.clear()
    for (const proxy of this.proxies.children)
      (proxy as THREE.Mesh).geometry.dispose()
    this.proxies.clear()
    const built = buildStaticCar(car.instances, this.lookup)
    built.group.traverse((object) => {
      if (object instanceof THREE.Mesh)
        object.castShadow = object.receiveShadow = true
    })
    this.content.add(built.group)
    this.carDispose = built.dispose
    this.bounds = built.bounds

    const proxies = buildPickProxies(car.instances, this.lookup)
    if (proxies.length > 0)
      this.proxies.add(...proxies)

    this.bench.children.slice().forEach(child => disposeMeshGeometries(child))
    this.bench.clear()
    this.bench.add(...buildBaseplate(built.bounds))
    this.arrow = buildForwardArrow(built.bounds, this.forward, this.showArrow)
    this.bench.add(this.arrow)

    // The shadow covers the car and no more, so its edges stay crisp.
    const centre = built.bounds.getCenter(new THREE.Vector3())
    const reach = built.bounds.getSize(new THREE.Vector3()).length() * 0.75 + 0.2
    this.sun.position.copy(centre).add(new THREE.Vector3(1.6, 3.4, 1.2))
    this.sun.target.position.copy(centre)
    Object.assign(this.sun.shadow.camera, { left: -reach, right: reach, top: reach, bottom: -reach, near: 0.2, far: 9 })
    this.sun.shadow.camera.updateProjectionMatrix()
    this.view.fit(built.bounds, !fit)
    this.dirty = true
  }

  /** The car's forward direction, as a flat arrow on the bench in front of it. */
  setForwardArrow(on: boolean) {
    this.showArrow = on
    if (this.arrow)
      this.arrow.visible = on
    this.dirty = true
  }

  /** Keeps the car clear of the controls, at once the first time and with a glide after that. */
  setInsets(insets: Insets, animate = true) {
    this.view.setInsets(insets)
    if (!this.bounds.isEmpty())
      this.view.fit(this.bounds, animate)
    this.dirty = true
  }

  setHighlights(highlights: Highlights, car: Pick<CarDocument, 'instances'>) {
    for (const child of this.highlights.children)
      (child as LineSegments2).geometry.dispose()
    this.highlights.clear()
    const byId = new Map(car.instances.map(instance => [instance.id, instance]))
    // Drawn in this order, so selected sits on top of a warning, and a warning on top of loose.
    for (const [ids, colour] of [[highlights.loose, '#ffb02e'], [highlights.warning, '#ff5470'], [highlights.selected, '#19e6ff']] as const) {
      const lines = buildHighlightLines(ids, byId, this.lookup, colour)
      if (lines)
        this.highlights.add(lines)
    }
    this.dirty = true
  }

  setPlacement(view: PlacementView | null) {
    this.ghostDispose.forEach(dispose => dispose())
    this.ghostDispose = []
    this.ghostBoxes = []
    this.placing.clear()
    const wasBelow = this.placement?.candidates[0]?.side === 'under'
    this.placement = view
    this.spots = view ? view.candidates.map(candidate => contactMetres(view.definition, candidate)) : []
    // Look at the side the piece goes on, and come back up afterwards.
    const below = view?.candidates[0]?.side === 'under'
    if (below !== wasBelow)
      this.view.goBelow(below)
    this.dirty = true
    if (!view)
      return

    if (view.candidates[0]?.side === 'axle') {
      const rings = buildAxleRings(view.definition, view.candidates, [view.candidates[view.focus], view.pair?.candidate])
      this.placing.add(rings)
      this.ghostDispose.push(() => disposeMeshGeometries(rings))
    }
    const focused = view.candidates[view.focus]
    if (!focused)
      return
    for (const piece of [{ definition: view.definition, candidate: focused }, ...(view.pair ? [view.pair] : [])]) {
      const ghost = buildGhost(piece.definition, piece.candidate, view.colour, this.lookup)
      this.placing.add(ghost.group)
      this.ghostDispose.push(ghost.dispose)
      const boxes = buildPickProxies([{ id: 'ghost', defId: piece.definition.id, defVersion: piece.definition.version, pos: piece.candidate.pos, yaw: piece.candidate.yaw, colour: view.colour, config: {} }], this.lookup)
      this.placing.add(...boxes)
      this.ghostBoxes.push(...boxes)
    }
  }

  setView(preset: ViewPreset, animate = true) {
    this.view.view(preset, this.forward, animate)
    this.dirty = true
  }

  zoom(factor: number) {
    this.view.zoom(factor)
    this.dirty = true
  }

  /** The spot one step away in a direction as seen on screen, for the arrow buttons. */
  nudge(direction: ScreenDirection): number {
    const view = this.placement
    const at = view && this.spots[view.focus]
    if (!view || !at)
      return view?.focus ?? -1
    this.view.update()
    return nudgePlacement(view.definition, view.candidates, view.focus, studStep(this.view.camera, at, direction))
  }

  /** The spot a finger at this point of the page means, or -1 for none. `lift` is how far above the finger to look. */
  aimAt(clientX: number, clientY: number, lift = FINGER_LIFT): number {
    const view = this.placement
    if (!view || view.candidates.length === 0)
      return -1
    const rect = this.canvas.getBoundingClientRect()
    const x = clientX - rect.left
    const y = clientY - rect.top - lift
    if (view.candidates[0]!.side === 'axle')
      return nearestOnScreen(this.spots, this.view.camera, rect.width, rect.height, x, y + lift).index
    this.castAt(clientX, clientY - lift)
    const hit = this.raycaster.intersectObjects(this.proxies.children, false)[0]
    if (!hit) {
      const near = nearestToRay(this.spots, this.raycaster.ray, BESIDE_REACH)
      return near
    }
    // Touching the side of a brick means that brick, so aim at its top (or its underside when looking from below).
    const box = new THREE.Box3().setFromObject(hit.object)
    const point = hit.point.clone()
    point.y = view.candidates[0]!.side === 'under' ? box.min.y : box.max.y
    return nearestPlacement(view.definition, view.candidates, toStuds(point), view.focus)
  }

  /** Where a spot is on the page, for tests that press on it. */
  screenOf(index: number): { x: number, y: number } | null {
    const spot = this.spots[index]
    if (!spot)
      return null
    this.view.update()
    const rect = this.canvas.getBoundingClientRect()
    const at = spot.clone().project(this.view.camera)
    return { x: rect.left + (at.x + 1) / 2 * rect.width, y: rect.top + (1 - at.y) / 2 * rect.height }
  }

  private castAt(clientX: number, clientY: number) {
    const rect = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.view.camera)
  }

  private onGhost(clientX: number, clientY: number) {
    this.castAt(clientX, clientY)
    return this.raycaster.intersectObjects(this.ghostBoxes, false).length > 0
  }

  /** Whether a finger going down here is about the piece being placed, rather than turning the car. */
  private touchesCar(clientX: number, clientY: number) {
    if (this.placement?.candidates[0]?.side === 'axle') {
      const rect = this.canvas.getBoundingClientRect()
      return nearestOnScreen(this.spots, this.view.camera, rect.width, rect.height, clientX - rect.left, clientY - rect.top).distance < RING_REACH
    }
    this.castAt(clientX, clientY)
    return this.raycaster.intersectObjects([...this.proxies.children, ...this.ghostBoxes], false).length > 0
  }

  private onDown = (event: PointerEvent) => {
    try {
      this.canvas.setPointerCapture(event.pointerId)
    }
    catch {
      // A synthetic or already-ended pointer cannot be captured; the press still counts.
    }
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size === 1) {
      const aiming = this.placement && this.touchesCar(event.clientX, event.clientY)
      const gesture: Gesture = aiming ? { kind: 'aim', lift: event.pointerType === 'mouse' ? 0 : FINGER_LIFT } : { kind: 'orbit' }
      this.press = { x: event.clientX, y: event.clientY, at: performance.now(), gesture }
      this.moved = false
    }
    else {
      this.press = null
      this.pinch = this.pointerDistance()
    }
  }

  private pointerDistance() {
    const [a, b] = [...this.pointers.values()]
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  private onMove = (event: PointerEvent) => {
    const previous = this.pointers.get(event.pointerId)
    if (!previous)
      return
    const dx = event.clientX - previous.x
    const dy = event.clientY - previous.y
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size === 1 && this.press) {
      if (Math.hypot(event.clientX - this.press.x, event.clientY - this.press.y) > TAP_SLOP)
        this.moved = true
      if (!this.moved)
        return
      if (this.press.gesture.kind === 'aim')
        this.aim(event.clientX, event.clientY, this.press.gesture.lift)
      else
        this.view.orbit(dx, dy)
      this.dirty = true
    }
    else if (this.pointers.size === 2) {
      const now = this.pointerDistance()
      if (this.pinch > 0 && now > 0)
        this.view.zoom(this.pinch / now)
      this.pinch = now
      // Two fingers moving together slide the view; each finger reports its own half of the move.
      this.view.slide(dx / 2, dy / 2)
      this.dirty = true
    }
  }

  private aim(clientX: number, clientY: number, lift: number) {
    const index = this.aimAt(clientX, clientY, lift)
    if (index >= 0 && index !== this.placement?.focus)
      this.onAim?.(index)
  }

  private onUp = (event: PointerEvent) => {
    const press = this.press
    const tapped = this.pointers.size === 1 && press && !this.moved && performance.now() - press.at < TAP_MS
    this.pointers.delete(event.pointerId)
    this.press = null
    this.pinch = 0
    if (tapped)
      this.tap(event.clientX, event.clientY)
  }

  private tap(clientX: number, clientY: number) {
    if (this.placement) {
      if (this.onGhost(clientX, clientY))
        this.onConfirm?.()
      else
        this.aim(clientX, clientY, 0)
      return
    }
    this.castAt(clientX, clientY)
    const hit = this.raycaster.intersectObjects(this.proxies.children, false)[0]
    this.onSelect?.((hit?.object.userData.instanceId as string | undefined) ?? null)
  }

  private onCancel = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId)
    this.press = null
  }

  private onWheel = (event: WheelEvent) => {
    event.preventDefault()
    this.zoom(event.deltaY > 0 ? 1.1 : 0.9)
  }

  private resize() {
    const parent = this.canvas.parentElement ?? this.canvas
    const width = Math.max(1, parent.clientWidth)
    const height = Math.max(1, parent.clientHeight)
    this.renderer.setSize(width, height, false)
    this.view.resize(width, height)
    this.dirty = true
  }

  /** Draw now if anything changed. Exposed so tests and screenshots can force a frame. */
  renderNow() {
    if (!this.dirty)
      return
    this.dirty = this.view.update()
    this.renderer.render(this.scene, this.view.camera)
  }

  private loop = () => {
    this.raf = requestAnimationFrame(this.loop)
    this.renderNow()
  }

  dispose() {
    cancelAnimationFrame(this.raf)
    this.resizeObserver.disconnect()
    this.canvas.removeEventListener('pointerdown', this.onDown)
    this.canvas.removeEventListener('pointermove', this.onMove)
    this.canvas.removeEventListener('pointerup', this.onUp)
    this.canvas.removeEventListener('pointercancel', this.onCancel)
    this.canvas.removeEventListener('wheel', this.onWheel)
    this.ghostDispose.forEach(dispose => dispose())
    this.carDispose?.()
    this.renderer.dispose()
  }
}
