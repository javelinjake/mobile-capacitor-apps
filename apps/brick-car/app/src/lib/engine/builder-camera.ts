import * as THREE from 'three'

export type ViewPreset = 'three-quarter' | 'front' | 'side' | 'top' | 'under'

/** Space taken by the controls around the edge, in pixels: the car is centred in what is left. */
export interface Insets { top: number, right: number, bottom: number, left: number }

const LOWEST = -1.25
const HIGHEST = 1.5
/** The angle the underside is shown from. */
const LOOK_UP = -0.62
const TURN_MS = 320

const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3

/** The editor's camera: it orbits the car, zooms, slides, and glides to a preset view. */
export class BuilderCamera {
  readonly camera = new THREE.PerspectiveCamera(36, 16 / 9, 0.02, 60)
  private target = new THREE.Vector3(0.3, 0.2, 0.4)
  private azimuth = 0.8
  private elevation = 0.5
  /** The distance that just frames the car, and how much closer or further the player has zoomed from it. */
  private framed = 1.6
  private zoomed = 1
  private offset = new THREE.Vector3()
  private glide: { target: THREE.Vector3, framed: number, start: number } | null = null
  private width = 1
  private height = 1
  private insets: Insets = { top: 0, right: 0, bottom: 0, left: 0 }
  private tween: { from: [number, number], to: [number, number], start: number } | null = null

  get isBelow() {
    return (this.tween?.to[1] ?? this.elevation) < 0
  }

  resize(width: number, height: number) {
    this.width = width
    this.height = height
    this.frame()
  }

  setInsets(insets: Insets) {
    this.insets = insets
    this.frame()
  }

  private frame() {
    const { top, right, bottom, left } = this.insets
    this.camera.aspect = this.width / this.height
    this.camera.setViewOffset(this.width, this.height, (right - left) / 2, (bottom - top) / 2, this.width, this.height)
    this.camera.updateProjectionMatrix()
  }

  /**
   * Frames the car. Called again as it grows, it glides to the new middle and keeps the player's own zoom, so a long
   * build never creeps off the edge of the screen.
   */
  fit(bounds: THREE.Box3, animate = false) {
    const target = bounds.getCenter(new THREE.Vector3())
    const radius = bounds.getSize(new THREE.Vector3()).length() / 2
    const clear = Math.min(this.height - this.insets.top - this.insets.bottom, this.width - this.insets.left - this.insets.right)
    const share = Math.max(0.35, clear / this.height)
    // A car never fills its own bounding ball, so it can come closer than one that did.
    const framed = Math.max(0.9, radius * 0.8 / Math.sin((this.camera.fov * Math.PI) / 360) / share)
    this.glide = { target, framed, start: animate ? performance.now() : -Infinity }
  }

  view(preset: ViewPreset, forward: readonly [number, number], animate: boolean) {
    const [fx, fz] = forward
    const front = Math.atan2(fx, fz)
    const left = Math.atan2(fz, -fx)
    const corner = front + 0.75 * Math.sign(Math.sin(left - front) || 1)
    const to: [number, number]
      = preset === 'front'
        ? [front, 0.18]
        : preset === 'side'
          ? [left, 0.12]
          : preset === 'top'
            ? [front, HIGHEST]
            : preset === 'under'
              ? [corner, LOOK_UP]
              : [corner, 0.5]
    // A preset shows the whole car again, wherever it had been slid or zoomed to.
    this.zoomed = 1
    this.offset.set(0, 0, 0)
    if (animate)
      this.tween = { from: [this.azimuth, this.elevation], to, start: performance.now() }
    else
      [this.azimuth, this.elevation] = to
  }

  /** Goes above or below the car, keeping the side it is seen from. */
  goBelow(below: boolean) {
    if (this.isBelow !== below)
      this.tween = { from: [this.azimuth, this.elevation], to: [this.azimuth, below ? LOOK_UP : 0.55], start: performance.now() }
  }

  orbit(dx: number, dy: number) {
    this.tween = null
    this.azimuth -= dx * 0.008
    this.elevation = THREE.MathUtils.clamp(this.elevation + dy * 0.006, LOWEST, HIGHEST)
  }

  zoom(factor: number) {
    this.zoomed = THREE.MathUtils.clamp(this.zoomed * factor, 0.3, 2.5)
  }

  slide(dx: number, dy: number) {
    const right = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 0)
    const up = new THREE.Vector3().setFromMatrixColumn(this.camera.matrixWorld, 1)
    const scale = this.framed * this.zoomed * 0.0012
    this.offset.addScaledVector(right, -dx * scale).addScaledVector(up, dy * scale)
  }

  /** Puts the camera where it should be now. Returns whether it is still gliding. */
  update(): boolean {
    const now = performance.now()
    if (this.tween) {
      const { from, to, start } = this.tween
      const eased = ease((now - start) / TURN_MS)
      const turn = Math.atan2(Math.sin(to[0] - from[0]), Math.cos(to[0] - from[0]))
      this.azimuth = from[0] + turn * eased
      this.elevation = from[1] + (to[1] - from[1]) * eased
      if (eased >= 1)
        this.tween = null
    }
    if (this.glide) {
      // Eased by a share of what is left each time, so a second piece placed mid-glide simply changes where it is going.
      const share = ease((now - this.glide.start) / TURN_MS)
      this.target.lerp(this.glide.target, share)
      this.framed += (this.glide.framed - this.framed) * share
      if (share >= 1)
        this.glide = null
    }
    const distance = this.framed * this.zoomed
    const centre = this.target.clone().add(this.offset)
    this.camera.position.set(
      centre.x + distance * Math.sin(this.azimuth) * Math.cos(this.elevation),
      centre.y + distance * Math.sin(this.elevation),
      centre.z + distance * Math.cos(this.azimuth) * Math.cos(this.elevation),
    )
    this.camera.lookAt(centre)
    this.camera.updateMatrixWorld()
    return this.tween !== null || this.glide !== null
  }
}
