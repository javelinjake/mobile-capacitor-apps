import type { CarDocument, DefinitionLookup, PartDefinition, PlacementCandidate } from '@ld/brick-car-core'
import { getDefinition } from '@ld/brick-car-core'
import * as THREE from 'three'
import { buildBaseplate, buildForwardArrow, buildGhost, buildHighlightLines, buildPickProxies, buildPlacementMarkers, disposeMeshGeometries } from './builder-overlays'
import { buildStaticCar } from './static-car'

export type ViewPreset = 'three-quarter' | 'front' | 'side' | 'top'
export type BuilderPick = { kind: 'candidate', index: number } | { kind: 'instance', id: string } | { kind: 'none' }

export interface Highlights {
  selected: readonly string[]
  loose: readonly string[]
  warning: readonly string[]
}

export interface PlacementView {
  definition: PartDefinition
  colour: string
  candidates: readonly PlacementCandidate[]
  focus: number
}

const MAX_MARKERS = 400

/**
 * The editor's 3D view: the car as built, an orbit camera, highlight outlines, and for placing a part the glowing
 * places it can go plus an exact preview of the focused one. Drawn on demand: nothing animates while you think.
 */
export class BuilderStage {
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.02, 60)
  private readonly raycaster = new THREE.Raycaster()
  private readonly content = new THREE.Group()
  private readonly overlay = new THREE.Group()
  private readonly proxies = new THREE.Group()
  private readonly baseplate = new THREE.Group()
  private carDispose: (() => void) | null = null
  private arrow: THREE.Group | null = null
  private showArrow = false
  private markers: THREE.InstancedMesh | null = null
  private markerCandidates: readonly PlacementCandidate[] = []
  private ghost: THREE.Object3D | null = null
  private readonly resizeObserver: ResizeObserver
  private raf = 0
  private dirty = true
  private forward: readonly [number, number] = [0, 1]
  private target = new THREE.Vector3(0.3, 0.2, 0.4)
  private azimuth = 0.8
  private elevation = 0.5
  private distance = 1.6
  private tween: { from: [number, number, number], to: [number, number, number], start: number } | null = null
  private readonly pointers = new Map<number, { x: number, y: number }>()
  private tapStart: { x: number, y: number, t: number } | null = null
  private pinch = 0
  private moved = false
  onPick: ((pick: BuilderPick) => void) | null = null
  private lookup: DefinitionLookup = getDefinition

  constructor(private readonly canvas: HTMLCanvasElement) {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    this.renderer.toneMapping = THREE.NeutralToneMapping
    this.scene.background = new THREE.Color('#12385f')
    this.scene.add(new THREE.HemisphereLight('#ffffff', '#6f8aa8', 1.7))
    const sun = new THREE.DirectionalLight('#fff6e6', 2.2)
    sun.position.set(2, 5, 3)
    this.scene.add(sun, this.content, this.overlay, this.proxies, this.baseplate)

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

  setCar(car: Pick<CarDocument, 'instances' | 'forward'>, fit = false) {
    this.forward = car.forward
    this.carDispose?.()
    this.content.clear()
    this.proxies.clear()
    const built = buildStaticCar(car.instances, this.lookup)
    this.content.add(built.group)
    this.carDispose = built.dispose

    const proxies = buildPickProxies(car.instances, this.lookup)
    if (proxies.length > 0)
      this.proxies.add(...proxies)

    this.drawBaseplate(built.bounds)
    this.drawArrow(built.bounds)
    if (fit)
      this.fit(built.bounds)
    this.dirty = true
  }

  /** The car's forward direction, as a flat arrow on the baseplate in front of it. */
  setForwardArrow(on: boolean) {
    this.showArrow = on
    if (this.arrow)
      this.arrow.visible = on
    this.dirty = true
  }

  private drawArrow(bounds: THREE.Box3) {
    if (this.arrow) {
      this.baseplate.remove(this.arrow)
      disposeMeshGeometries(this.arrow)
    }
    this.arrow = buildForwardArrow(bounds, this.forward, this.showArrow)
    this.baseplate.add(this.arrow)
  }

  private drawBaseplate(bounds: THREE.Box3) {
    this.baseplate.clear()
    this.baseplate.add(...buildBaseplate(bounds))
  }

  private fit(bounds: THREE.Box3) {
    this.target.copy(bounds.getCenter(new THREE.Vector3()))
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2
    this.distance = Math.max(0.8, (radius / Math.sin((this.camera.fov * Math.PI) / 360)) * 1.05)
  }

  setHighlights(highlights: Highlights, car: Pick<CarDocument, 'instances'>) {
    this.overlay.children.slice().forEach((child) => {
      if (child.userData.highlight) {
        this.overlay.remove(child)
        child.traverse((object) => {
          if (object instanceof THREE.LineSegments)
            object.geometry.dispose()
        })
      }
    })
    const byId = new Map(car.instances.map(instance => [instance.id, instance]))
    // Drawn in this order, so selected sits on top of a warning, and a warning on top of loose.
    for (const [ids, colour] of [[highlights.loose, '#ffb02e'], [highlights.warning, '#ff5470'], [highlights.selected, '#19e6ff']] as const) {
      const lines = buildHighlightLines(ids, byId, this.lookup, colour)
      if (lines)
        this.overlay.add(lines)
    }
    this.dirty = true
  }

  setPlacement(view: PlacementView | null) {
    if (this.markers) {
      this.overlay.remove(this.markers)
      this.markers.geometry.dispose()
      this.markers = null
    }
    if (this.ghost) {
      this.overlay.remove(this.ghost)
      disposeMeshGeometries(this.ghost)
      this.ghost = null
    }
    this.markerCandidates = []
    if (!view) {
      this.dirty = true
      return
    }
    const candidates = view.candidates.slice(0, MAX_MARKERS)
    this.markerCandidates = candidates
    this.markers = buildPlacementMarkers(view.definition, candidates)
    this.overlay.add(this.markers)

    const focused = view.candidates[view.focus]
    if (focused) {
      this.ghost = buildGhost(view.definition, focused, view.colour, this.lookup)
      this.overlay.add(this.ghost)
    }
    this.dirty = true
  }

  /** The candidates that sit on top of each other on screen, nearest first: what the cycle arrows step through. */
  stackAt(index: number): number[] {
    const here = this.markerCandidates[index]
    if (!here || !this.markers)
      return [index]
    const projected = this.markerCandidates.map((_, i) => {
      const matrix = new THREE.Matrix4()
      this.markers!.getMatrixAt(i, matrix)
      const point = new THREE.Vector3().setFromMatrixPosition(matrix)
      const distance = point.distanceTo(this.camera.position)
      point.project(this.camera)
      return { i, x: point.x, y: point.y, distance }
    })
    const anchor = projected[index]!
    const aspect = this.camera.aspect
    return projected
      .filter(p => Math.hypot((p.x - anchor.x) * aspect, p.y - anchor.y) < 0.06)
      .sort((a, b) => a.distance - b.distance)
      .map(p => p.i)
  }

  setView(preset: ViewPreset, animate = true) {
    const [fx, fz] = this.forward
    const front = Math.atan2(fx, fz)
    const left = Math.atan2(fz, -fx)
    const to: [number, number, number] = preset === 'front'
      ? [front, 0.18, this.distance]
      : preset === 'side'
        ? [left, 0.12, this.distance]
        : preset === 'top'
          ? [front, 1.5, this.distance * 1.1]
          : [front + 0.75 * Math.sign(Math.sin(left - front) || 1), 0.5, this.distance]
    if (animate)
      this.tween = { from: [this.azimuth, this.elevation, this.distance], to, start: performance.now() }
    else
      [this.azimuth, this.elevation, this.distance] = to
    this.dirty = true
  }

  zoom(factor: number) {
    this.distance = THREE.MathUtils.clamp(this.distance * factor, 0.4, 8)
    this.dirty = true
  }

  private pick(clientX: number, clientY: number): BuilderPick {
    const rect = this.canvas.getBoundingClientRect()
    const ndc = new THREE.Vector2(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
    this.raycaster.setFromCamera(ndc, this.camera)
    if (this.markers && this.markerCandidates.length > 0) {
      // A fat target: markers are small and thumbs are not.
      this.raycaster.params.Points = { threshold: 0.03 }
      let best = -1
      let bestScore = Infinity
      const matrix = new THREE.Matrix4()
      for (let i = 0; i < this.markerCandidates.length; i++) {
        this.markers.getMatrixAt(i, matrix)
        const point = new THREE.Vector3().setFromMatrixPosition(matrix)
        const projected = point.clone().project(this.camera)
        const dx = (projected.x - ndc.x) * rect.width / 2
        const dy = (projected.y - ndc.y) * rect.height / 2
        const distance = Math.hypot(dx, dy)
        if (distance < 28 && distance < bestScore) {
          best = i
          bestScore = distance
        }
      }
      if (best >= 0)
        return { kind: 'candidate', index: best }
    }
    const hit = this.raycaster.intersectObjects(this.proxies.children, false)[0]
    const id = hit?.object.userData.instanceId as string | undefined
    return id ? { kind: 'instance', id } : { kind: 'none' }
  }

  private onDown = (event: PointerEvent) => {
    this.canvas.setPointerCapture(event.pointerId)
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY })
    if (this.pointers.size === 1) {
      this.tapStart = { x: event.clientX, y: event.clientY, t: performance.now() }
      this.moved = false
    }
    else {
      this.tapStart = null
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
    if (this.pointers.size === 1) {
      if (this.tapStart && Math.hypot(event.clientX - this.tapStart.x, event.clientY - this.tapStart.y) > 8)
        this.moved = true
      if (this.moved) {
        this.azimuth -= dx * 0.008
        this.elevation = THREE.MathUtils.clamp(this.elevation + dy * 0.006, 0.05, 1.5)
        this.tween = null
        this.dirty = true
      }
    }
    else if (this.pointers.size === 2) {
      const now = this.pointerDistance()
      if (this.pinch > 0 && now > 0)
        this.distance = THREE.MathUtils.clamp(this.distance * (this.pinch / now), 0.4, 8)
      this.pinch = now
      // Two fingers moving together slide the view.
      const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0)
      const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1)
      const scale = this.distance * 0.0012
      this.target.addScaledVector(right, -dx * scale * 0.5).addScaledVector(up, dy * scale * 0.5)
      this.dirty = true
    }
  }

  private onUp = (event: PointerEvent) => {
    const wasSingle = this.pointers.size === 1
    this.pointers.delete(event.pointerId)
    if (wasSingle && this.tapStart && !this.moved && performance.now() - this.tapStart.t < 500)
      this.onPick?.(this.pick(event.clientX, event.clientY))
    this.tapStart = null
    this.pinch = 0
  }

  private onCancel = (event: PointerEvent) => {
    this.pointers.delete(event.pointerId)
    this.tapStart = null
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
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.dirty = true
  }

  /** Draw now if anything changed. Exposed so tests and screenshots can force a frame. */
  renderNow() {
    if (this.tween) {
      const t = Math.min(1, (performance.now() - this.tween.start) / 280)
      const eased = 1 - (1 - t) ** 3
      const delta = Math.atan2(Math.sin(this.tween.to[0] - this.tween.from[0]), Math.cos(this.tween.to[0] - this.tween.from[0]))
      this.azimuth = this.tween.from[0] + delta * eased
      this.elevation = this.tween.from[1] + (this.tween.to[1] - this.tween.from[1]) * eased
      this.distance = this.tween.from[2] + (this.tween.to[2] - this.tween.from[2]) * eased
      if (t >= 1)
        this.tween = null
      this.dirty = true
    }
    if (!this.dirty)
      return
    this.dirty = false
    this.camera.position.set(
      this.target.x + this.distance * Math.sin(this.azimuth) * Math.cos(this.elevation),
      this.target.y + this.distance * Math.sin(this.elevation),
      this.target.z + this.distance * Math.cos(this.azimuth) * Math.cos(this.elevation),
    )
    this.camera.lookAt(this.target)
    this.camera.updateMatrixWorld()
    this.renderer.render(this.scene, this.camera)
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
    this.carDispose?.()
    this.renderer.dispose()
  }
}
