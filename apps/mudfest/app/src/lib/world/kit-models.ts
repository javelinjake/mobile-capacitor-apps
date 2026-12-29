import type { KitType, Stall, StallType, Weekend } from '@ld/mudfest-core'
import type { MeshStandardMaterial } from 'three'
import type { Materials } from './shapes'
import { KIT } from '@ld/mudfest-core'
import { AdditiveBlending, DataTexture, Group, LinearFilter, Mesh, MeshBasicMaterial, PlaneGeometry } from 'three'
import { SlideModel } from './machines'
import { PALETTE } from './palette'
import { Model } from './shapes'
import { STALLS } from './stalls'

interface Standing {
  type: StallType
  group: Group
  slide: SlideModel | null
  cross: Group
  /** Counts down from 1 as it lands or bounces. */
  drop: number
  shut: boolean
}

/** Everything standing on the field, kept in step with the rules: new things drop in, shut things get two planks across. */
export class KitModels {
  readonly group = new Group()
  private readonly standing = new Map<number, Standing>()
  private readonly ghost = new Group()
  private readonly tiles: Mesh[] = []
  private readonly fine = new MeshBasicMaterial({ color: PALETTE.yellow, transparent: true, opacity: 0.55, depthWrite: false })
  private readonly wrong = new MeshBasicMaterial({ color: PALETTE.red, transparent: true, opacity: 0.6, depthWrite: false })
  /** Lamplight on the grass in front of each stall, once it is dark. */
  private readonly glow = new MeshBasicMaterial({ color: PALETTE.lamplight, map: glowPicture(), transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false })
  private readonly pool = new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)
  private readonly previews = new Map<StallType, Group>()
  /** Set when the shadows need drawing again. */
  changed = true

  constructor(private readonly materials: Materials, private readonly mud: MeshStandardMaterial) {
    const tile = new PlaneGeometry(0.94, 0.94).rotateX(-Math.PI / 2)
    for (let i = 0; i < 6; i++) {
      const mesh = new Mesh(tile, this.fine)
      mesh.renderOrder = 5
      this.tiles.push(mesh)
      this.ghost.add(mesh)
    }
    this.ghost.visible = false
    this.group.add(this.ghost)
  }

  private make(type: StallType): { group: Group, slide: SlideModel | null } {
    if (type !== 'slide')
      return { group: STALLS[type]().build(this.materials), slide: null }
    const slide = new SlideModel(this.materials, this.mud)
    return { group: slide.group, slide }
  }

  private add(stall: Stall, drops: boolean) {
    const { group, slide } = this.make(stall.type)
    const { w, h } = KIT[stall.type]
    const holder = new Group()
    holder.add(group)
    holder.position.set(stall.gx + w / 2, 0, stall.gy + h / 2)
    const cross = shutCross().build(this.materials)
    cross.visible = false
    cross.position.set(0, 0, h / 2)
    holder.add(cross)
    const glow = new Mesh(this.pool, this.glow)
    glow.scale.set(w + 3, 1, h + 3.4)
    glow.position.set(0, 0.09, stall.type === 'slide' ? 0.6 : 0.8)
    glow.renderOrder = 2
    glow.name = 'glow'
    holder.add(glow)
    this.group.add(holder)
    this.standing.set(stall.id, { type: stall.type, group: holder, slide, cross, drop: drops ? 1 : 0, shut: false })
    this.changed = true
  }

  clear() {
    for (const { group } of this.standing.values())
      this.remove(group)
    this.standing.clear()
    this.hideGhost()
  }

  private remove(group: Group) {
    this.group.remove(group)
    group.traverse((child) => {
      if (child instanceof Mesh && child.name !== 'glow')
        child.geometry.dispose()
    })
    this.changed = true
  }

  /** A little hop, for something that just did its job. */
  hop(id: number, much = 0.35) {
    const one = this.standing.get(id)
    if (one)
      one.drop = Math.max(one.drop, much)
  }

  splosh(id: number) {
    this.standing.get(id)?.slide?.bounce()
  }

  update(w: Weekend, dt: number, now: number, moves: boolean, first: boolean, night = 0) {
    this.glow.opacity = night * 0.42
    // Not drawn at all by day, when it would light nothing.
    this.glow.visible = night > 0.01
    for (const stall of w.stalls) {
      if (!this.standing.has(stall.id))
        this.add(stall, moves && !first)
    }
    for (const [id, one] of this.standing) {
      const stall = w.stalls.find(other => other.id === id)
      if (!stall) {
        this.remove(one.group)
        this.standing.delete(id)
        continue
      }
      if (one.drop > 0) {
        one.drop = Math.max(0, one.drop - dt * 2.4)
        const t = one.drop
        // Drops in, squashes, and stands up again.
        const squash = Math.sin(t * Math.PI * 2.5) * t * 0.22
        one.group.scale.set(1 + squash, 1 - squash, 1 + squash)
        one.group.position.y = t > 0.6 ? (t - 0.6) * 3.5 : 0
        if (one.drop === 0) {
          one.group.scale.set(1, 1, 1)
          one.group.position.y = 0
          this.changed = true
        }
      }
      one.cross.visible = stall.shut && w.phase === 'live'
      one.slide?.update(stall, dt, now)
    }
  }

  /** Where something would go, while a finger is still deciding. */
  showGhost(type: KitType, gx: number, gy: number, fits: boolean) {
    const { w, h } = KIT[type]
    this.ghost.visible = true
    this.ghost.position.set(gx, 0.05, gy)
    this.tiles.forEach((tile, i) => {
      tile.visible = i < w * h
      tile.position.set(i % w + 0.5, 0, Math.floor(i / w) + 0.5)
      tile.material = fits ? this.fine : this.wrong
    })
    for (const [other, preview] of this.previews)
      preview.visible = other === type
    if (type !== 'boards' && !this.previews.has(type)) {
      const { group } = this.make(type)
      this.previews.set(type, group)
      this.ghost.add(group)
    }
    if (type !== 'boards')
      this.previews.get(type)!.position.set(w / 2, 0.1, h / 2)
  }

  hideGhost() {
    this.ghost.visible = false
  }

  dispose() {
    this.clear()
    this.glow.map?.dispose()
    this.glow.dispose()
    this.pool.dispose()
    this.fine.dispose()
    this.wrong.dispose()
  }
}

/** Two planks nailed across whatever is shut. */
function shutCross(): Model {
  const model = new Model()
  for (const lean of [0.42, -0.42])
    model.box(1.5, 0.17, 0.05, 0, 0.46, 0.1, PALETTE.wood, { rz: lean, round: 0.02 })
  model.box(0.62, 0.26, 0.04, 0, 0.42, 0.16, PALETTE.red, { round: 0.02 })
  model.box(0.46, 0.05, 0.045, 0, 0.525, 0.165, PALETTE.white, { round: 0 })
  return model
}

/** A soft round light, brightest in the middle. */
function glowPicture(): DataTexture {
  const size = 32
  const data = new Uint8Array(size * size * 4)
  for (let i = 0; i < size * size; i++) {
    const far = Math.hypot(i % size - 15.5, Math.floor(i / size) - 15.5) / 15.5
    const light = Math.max(0, 1 - far) ** 2 * 255
    data.set([light, light, light, 255], i * 4)
  }
  const texture = new DataTexture(data, size, size)
  texture.magFilter = LinearFilter
  texture.minFilter = LinearFilter
  texture.needsUpdate = true
  return texture
}
