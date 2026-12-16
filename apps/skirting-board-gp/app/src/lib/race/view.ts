import type * as THREE from 'three'

/** The room fit: the track's bounds in view space, and how many world units one CSS pixel covers at zoom 1. */
export interface Fit {
  midX: number
  midY: number
  halfX: number
  halfY: number
  unitsPerPx: number
}

export const ZOOM = { min: 0.75, max: 2.2, follow: 2 } as const
/** A press that moves further than this is a drag, not a tap (spec: 10 logical pixels). */
const DRAG_PX = 10
/** How quickly the camera closes on where it is going: the fraction left after one second is e^-SMOOTHING. */
const SMOOTHING = 7

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp01 = (value: number) => Math.min(1, Math.max(0, value))
export const ease = (t: number) => t * t * (3 - 2 * t)

/** What the drawing reveal shows at fraction `t` of its 0.8 s. */
export interface RevealMix {
  /** Opacity of the route being replaced: gone by 40%. */
  old: number
  /** How much of the new route's blueprint line is drawn: all of it by 70%. */
  trace: number
  /** That line's opacity: it fades over the last 15%. */
  traceOpacity: number
  /** Opacity of the new track: from 45% to the end. */
  track: number
  /** Camera blend and the hallway's brightness, eased. */
  blend: number
}

export function revealMix(t: number): RevealMix {
  const at = clamp01(t)
  return {
    old: 1 - clamp01(at * 2.5),
    trace: clamp01(at / 0.7),
    traceOpacity: 1 - clamp01((at - 0.85) / 0.15),
    track: clamp01((at - 0.45) / 0.55),
    blend: ease(at),
  }
}

export function blendFit(from: Fit, to: Fit, t: number): Fit {
  return {
    midX: lerp(from.midX, to.midX, t),
    midY: lerp(from.midY, to.midY, t),
    halfX: lerp(from.halfX, to.halfX, t),
    halfY: lerp(from.halfY, to.halfY, t),
    unitsPerPx: lerp(from.unitsPerPx, to.unitsPerPx, t),
  }
}

/**
 * Where the camera looks: a zoom against the room fit and a pan from its centre, eased toward a goal. Following a car
 * moves the goal every frame. Screen sizes are CSS pixels; the anchor is the centre of the band the HUD leaves free.
 */
export class CameraView {
  zoom = 1
  panX = 0
  panY = 0
  private goal = { zoom: 1, panX: 0, panY: 0 }
  follow: number | null = null
  snap = false

  /** Points the orthographic camera's frustum at the current view. */
  apply(camera: THREE.OrthographicCamera, fit: Fit, size: { width: number, height: number }, anchorY: number) {
    const units = fit.unitsPerPx / this.zoom
    const centreX = fit.midX + this.panX
    const centreY = fit.midY + this.panY
    camera.left = centreX - (size.width / 2) * units
    camera.right = centreX + (size.width / 2) * units
    camera.top = centreY + anchorY * units
    camera.bottom = centreY - (size.height - anchorY) * units
    camera.updateProjectionMatrix()
  }

  /** Eases toward the goal. Returns whether it is still moving. */
  step(seconds: number): boolean {
    const t = this.snap ? 1 : 1 - Math.exp(-SMOOTHING * Math.min(seconds, 0.1))
    this.zoom = lerp(this.zoom, this.goal.zoom, t)
    this.panX = lerp(this.panX, this.goal.panX, t)
    this.panY = lerp(this.panY, this.goal.panY, t)
    const moving = Math.abs(this.zoom - this.goal.zoom) > 1e-3 || Math.abs(this.panX - this.goal.panX) > 1e-4 || Math.abs(this.panY - this.goal.panY) > 1e-4
    if (!moving) {
      this.zoom = this.goal.zoom
      this.panX = this.goal.panX
      this.panY = this.goal.panY
    }
    return moving
  }

  /** Aims at a point in view space, relative to the fit's centre (a followed car). */
  aim(x: number, y: number) {
    this.goal.panX = x
    this.goal.panY = y
  }

  home() {
    this.follow = null
    this.goal = { zoom: 1, panX: 0, panY: 0 }
  }

  startFollowing(slot: number) {
    this.follow = slot
    this.goal.zoom = Math.max(this.goal.zoom, ZOOM.follow)
  }

  /** Moves by a drag of `dx, dy` CSS pixels, at once. Ends any follow. */
  drag(dx: number, dy: number, fit: Fit) {
    this.follow = null
    const units = fit.unitsPerPx / this.zoom
    this.set(this.zoom, this.panX - dx * units, this.panY + dy * units, fit)
  }

  /** Zooms by `factor`, keeping the point under (`offsetX`, `offsetY`) pixels from the anchor where it is. */
  pinch(factor: number, offsetX: number, offsetY: number, fit: Fit) {
    const zoom = Math.min(ZOOM.max, Math.max(ZOOM.min, this.zoom * factor))
    const change = fit.unitsPerPx * (1 / this.zoom - 1 / zoom)
    this.set(zoom, this.panX + offsetX * change, this.panY - offsetY * change, fit)
  }

  private set(zoom: number, panX: number, panY: number, fit: Fit) {
    // Keep the centre of the view over the built track.
    const x = Math.max(-fit.halfX, Math.min(fit.halfX, panX))
    const y = Math.max(-fit.halfY, Math.min(fit.halfY, panY))
    this.zoom = zoom
    this.panX = x
    this.panY = y
    this.goal = { zoom, panX: x, panY: y }
  }
}

export interface GestureHandlers {
  tap: (x: number, y: number) => void
  drag: (dx: number, dy: number) => void
  /** Zoom by `factor` about the point (`x`, `y`) in canvas pixels. */
  pinch: (factor: number, x: number, y: number) => void
}

/**
 * Taps, one-finger drags, two-finger pinches and the mouse wheel on the canvas. Each press has one owner until it is
 * released; a press that moves past the drag threshold never becomes a tap. Returns a function that detaches it.
 */
export function attachGestures(canvas: HTMLCanvasElement, handlers: GestureHandlers): () => void {
  const pointers = new Map<number, { x: number, y: number, startX: number, startY: number }>()
  let dragging = false
  let pinched = false
  const local = (event: PointerEvent | WheelEvent) => {
    const box = canvas.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  const down = (event: PointerEvent) => {
    canvas.setPointerCapture?.(event.pointerId)
    const point = local(event)
    pointers.set(event.pointerId, { ...point, startX: point.x, startY: point.y })
    if (pointers.size === 1) {
      dragging = false
      pinched = false
    }
  }

  const move = (event: PointerEvent) => {
    const pointer = pointers.get(event.pointerId)
    if (!pointer)
      return
    const point = local(event)
    if (pointers.size === 1 && !pinched) {
      if (!dragging && Math.hypot(point.x - pointer.startX, point.y - pointer.startY) > DRAG_PX)
        dragging = true
      if (dragging)
        handlers.drag(point.x - pointer.x, point.y - pointer.y)
    }
    else if (pointers.size === 2) {
      pinched = true
      const [a, b] = [...pointers.values()]
      const other = a === pointer ? b! : a!
      const before = Math.hypot(pointer.x - other.x, pointer.y - other.y)
      const after = Math.hypot(point.x - other.x, point.y - other.y)
      if (before > 0)
        handlers.pinch(after / before, (point.x + other.x) / 2, (point.y + other.y) / 2)
    }
    pointer.x = point.x
    pointer.y = point.y
  }

  const up = (event: PointerEvent) => {
    const pointer = pointers.get(event.pointerId)
    pointers.delete(event.pointerId)
    if (pointer && event.type === 'pointerup' && pointers.size === 0 && !dragging && !pinched)
      handlers.tap(pointer.x, pointer.y)
  }

  const wheel = (event: WheelEvent) => {
    event.preventDefault()
    const point = local(event)
    handlers.pinch(Math.exp(-event.deltaY * 0.0015), point.x, point.y)
  }

  canvas.addEventListener('pointerdown', down)
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerup', up)
  canvas.addEventListener('pointercancel', up)
  canvas.addEventListener('wheel', wheel, { passive: false })
  return () => {
    canvas.removeEventListener('pointerdown', down)
    canvas.removeEventListener('pointermove', move)
    canvas.removeEventListener('pointerup', up)
    canvas.removeEventListener('pointercancel', up)
    canvas.removeEventListener('wheel', wheel)
  }
}
