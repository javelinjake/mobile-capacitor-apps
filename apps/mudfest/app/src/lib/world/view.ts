import { GH, GW } from '@ld/mudfest-core'
import { MathUtils, PerspectiveCamera, Plane, Raycaster, Vector2, Vector3 } from 'three'

/** What the camera is for: the whole field, laying things out, the show from low down, or one place close up. */
export type Shot = 'play' | 'build' | 'show' | { at: readonly [number, number] }

export interface Insets { top: number, bottom: number }

interface Pose {
  x: number
  z: number
  /** How far back it stands, in squares. */
  far: number
  /** How steeply it looks down, in degrees. */
  pitch: number
  turn: number
  /** How high up it looks. */
  high: number
  /** How wide it sees, in degrees from top to bottom. Wide and near for the show, long and far for the whole field. */
  fov: number
}

const FOV = 24
const SHOW_FOV = 52
const CLOSEST = 9

/**
 * Where the camera is. The whole field always fits between the panels at the top and bottom of the screen, whatever the
 * phone's shape; two fingers go in for a closer look, and it never goes anywhere there is nothing to see.
 */
export class View {
  readonly camera = new PerspectiveCamera(FOV, 1, 1, 200)
  private shot: Shot = 'play'
  private insets: Insets = { top: 0, bottom: 0 }
  private size = { width: 1, height: 1 }
  /** What fingers have added: 1 is the whole field. */
  private zoom = 1
  private panX = 0
  private panZ = 0
  private readonly pose: Pose = { x: 7.5, z: 9.6, far: 34, pitch: 50, turn: 0, high: 0.2, fov: FOV }
  private readonly target = new Vector3()
  private readonly ray = new Raycaster()
  private readonly pointer = new Vector2()
  private readonly hit = new Vector3()
  private readonly level = new Plane(new Vector3(0, 1, 0), 0)
  private settled = false
  private shake = 0
  private moving = true

  setSize(width: number, height: number) {
    this.size = { width, height }
    this.camera.aspect = width / height
    this.settled = false
  }

  setInsets(insets: Insets) {
    this.insets = insets
  }

  setShot(shot: Shot, cut = false) {
    this.shot = shot
    if (shot === 'show')
      this.resetZoom()
    if (cut)
      this.settled = false
  }

  resetZoom() {
    this.zoom = 1
    this.panX = 0
    this.panZ = 0
  }

  get zoomed() {
    return this.zoom > 1.04
  }

  /** Two fingers: how much further apart they are, how far their middle moved, and where it is, all in pixels. */
  pinch(by: number, dx: number, dy: number, px: number, py: number) {
    const { top, bottom } = this.insets
    const squares = this.squaresPerPixel()
    const before = this.zoom
    this.zoom = MathUtils.clamp(this.zoom * by, 1, 2.8)
    // Whatever is between the fingers stays between them.
    const closer = 1 - before / this.zoom
    const middle = top + (this.size.height - top - bottom) / 2
    this.panX += ((px - this.size.width / 2) * closer - dx) * squares
    this.panZ += ((py - middle) * closer - dy) * squares * 1.25
    const room = 1 - 1 / this.zoom
    this.panX = MathUtils.clamp(this.panX, -7.6 * room, 7.6 * room)
    this.panZ = MathUtils.clamp(this.panZ, -10.5 * room, 10.5 * room)
  }

  bump(much: number) {
    this.shake = Math.min(0.22, this.shake + much)
  }

  /** How many squares a pixel covers in the middle of the picture. */
  squaresPerPixel(): number {
    return 2 * this.pose.far * Math.tan(MathUtils.degToRad(this.pose.fov / 2)) / this.size.height
  }

  /** Far enough back that the field's width and its length both fit in what the panels leave. */
  private fit(pitch: number, wide: number, long: number): number {
    const half = Math.tan(MathUtils.degToRad(FOV / 2))
    const { width, height } = this.size
    const open = Math.max(0.3, (height - this.insets.top - this.insets.bottom) / height)
    const forWidth = wide / 2 / (half * width / height)
    const forLength = long * Math.sin(MathUtils.degToRad(pitch)) / 2 / (half * open)
    // The near edge is closer than the middle, and looks wider for it.
    return Math.max(forWidth + long * 0.36 * Math.cos(MathUtils.degToRad(pitch)), forLength)
  }

  private goal(now: number, moves: boolean): Pose {
    const { shot } = this
    if (shot === 'show') {
      const sway = moves ? Math.sin(now * 0.11) : 0.3
      // The stage from side to side, on any shape of phone, with the crowd in front of it.
      const far = Math.min(27, 6 / (Math.tan(MathUtils.degToRad(SHOW_FOV / 2)) * this.size.width / this.size.height))
      // Lower down the more room there is, so the crowd fills it rather than the sky.
      const open = (this.size.height - this.insets.top - this.insets.bottom) / this.size.height
      return { x: 7.5 + sway * 0.5, z: 2.4, far, pitch: 11, turn: sway * 0.16, high: MathUtils.mapLinear(MathUtils.clamp(open, 0.25, 0.65), 0.25, 0.65, 2.6, 0.7), fov: SHOW_FOV }
    }
    if (typeof shot === 'object')
      return { x: shot.at[0], z: shot.at[1], far: 17, pitch: 36, turn: 0.12, high: 0.2, fov: FOV }
    const pitch = shot === 'build' ? 67 : 60
    const far = this.fit(pitch, GW + 0.5, GH + 3.2)
    return { x: GW / 2 + this.panX, z: GH / 2 - 0.9 + this.panZ, far: Math.max(CLOSEST, far / this.zoom), pitch, turn: 0, high: 0.2, fov: FOV }
  }

  update(now: number, dt: number, moves: boolean) {
    const goal = this.goal(now, moves)
    const much = this.settled && moves ? 1 - Math.exp(-dt * (typeof this.shot === 'object' ? 3.4 : this.zoomed ? 16 : 4.6)) : 1
    this.settled = true
    this.moving = false
    for (const key of ['x', 'z', 'far', 'pitch', 'turn', 'high', 'fov'] as const) {
      const gap = goal[key] - this.pose[key]
      if (Math.abs(gap) > 0.002)
        this.moving = true
      this.pose[key] += gap * much
    }
    const { x, z, far, pitch, turn, high, fov } = this.pose
    const up = MathUtils.degToRad(pitch)
    this.shake = this.shake > 0.002 ? this.shake * Math.exp(-dt * 7) : 0
    const jolt = moves ? this.shake : 0
    this.target.set(x + Math.sin(now * 61) * jolt, high + Math.sin(now * 47) * jolt, z)
    this.camera.position.set(
      this.target.x + Math.sin(turn) * Math.cos(up) * far,
      this.target.y + Math.sin(up) * far,
      this.target.z + Math.cos(turn) * Math.cos(up) * far,
    )
    this.camera.lookAt(this.target)
    // The middle of the picture is the middle of what the panels leave.
    const { width, height } = this.size
    this.camera.fov = fov
    this.camera.setViewOffset(width, height, 0, (this.insets.bottom - this.insets.top) / 2, width, height)
    this.camera.updateMatrixWorld()
  }

  /** How far the camera is from what it is looking at. */
  get far() {
    return this.pose.far
  }

  /** Down low for the show, with its back to the gate, which would be in the way. */
  get isLow() {
    return this.pose.pitch < 32
  }

  get isMoving() {
    return this.moving || this.shake > 0
  }

  /** The place on the field under a point on the screen, in the field's own squares. `tilt` is how far the field leans. */
  fieldAt(px: number, py: number, tilt: number): [number, number] {
    this.pointer.set(px / this.size.width * 2 - 1, 1 - py / this.size.height * 2)
    this.ray.setFromCamera(this.pointer, this.camera)
    this.level.normal.set(0, Math.cos(tilt), Math.sin(tilt))
    this.level.constant = -10 * Math.sin(tilt)
    if (!this.ray.ray.intersectPlane(this.level, this.hit))
      return [-1, -1]
    return [this.hit.x, 10 + (this.hit.z - 10) / Math.cos(tilt)]
  }

  /** Where a place in the world is on the screen, in pixels. */
  screenAt(at: Vector3): [number, number] {
    const seen = at.project(this.camera)
    return [(seen.x + 1) / 2 * this.size.width, (1 - seen.y) / 2 * this.size.height]
  }
}
