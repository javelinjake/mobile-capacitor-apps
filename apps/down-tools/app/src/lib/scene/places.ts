import type { SiteId } from '@ld/down-tools-core'
import type { GroundUniforms } from './ground-shader'
import type { ModelFile, Models } from './models'
import { BALANCE, courseAt, PLACES } from '@ld/down-tools-core'
import * as THREE from 'three'
import { GAPS } from './ground-shader'
import { GAP, SHAFT, topOf } from './layout'
import { PALETTE } from './palette'

interface Room {
  parts: readonly { file: ModelFile, name: string, drives?: boolean }[]
  /** Where its floor is in its own model, and how big to draw it. */
  floor: number
  size: number
}

const ROOMS: Record<string, Room> = {
  shelter: { parts: [{ file: 'scenery', name: 'shelter' }], floor: -1.15, size: 0.82 },
  tube: { parts: [{ file: 'scenery', name: 'tube' }, { file: 'scenery', name: 'train', drives: true }], floor: -1.55, size: 0.68 },
  crystals: { parts: [{ file: 'places', name: 'crystals' }], floor: 0, size: 1 },
  dinosaur: { parts: [{ file: 'places', name: 'cave_bones' }], floor: 0, size: 1 },
  lake: { parts: [{ file: 'scenery', name: 'lake' }], floor: -1.9, size: 0.85 },
  ship: { parts: [{ file: 'scenery', name: 'ship' }], floor: -1.75, size: 0.6 },
  record: { parts: [{ file: 'places', name: 'record' }], floor: 0, size: 1 },
  mushrooms: { parts: [{ file: 'scenery', name: 'mushrooms' }], floor: -2, size: 0.6 },
  middle: { parts: [{ file: 'scenery', name: 'middle' }], floor: -1.5, size: 0.7 },
  flag: { parts: [{ file: 'places', name: 'flag' }], floor: 0, size: 1 },
  cheese: { parts: [{ file: 'places', name: 'cheese' }], floor: 0, size: 1 },
  saucers: { parts: [{ file: 'places', name: 'saucers' }], floor: 0, size: 1 },
}

/** How far the train goes, and how long it takes to come round again. */
const TRACK = 9
const TRAIN_EVERY = 7

/** The places that were already down there, seen through a gap in the back wall as you dig past. */
export class PlacesScene {
  readonly group = new THREE.Group()
  private readonly shown = new Map<string, { group: THREE.Group, train: THREE.Object3D | null, y: number }>()
  private readonly behind: THREE.Mesh<THREE.BoxGeometry, THREE.MeshBasicMaterial>

  constructor(private readonly models: Models, private readonly material: THREE.Material, private readonly shared: GroundUniforms) {
    this.behind = new THREE.Mesh(new THREE.BoxGeometry(5.6, 3.2, 2.3), new THREE.MeshBasicMaterial({ color: PALETTE.cave, side: THREE.BackSide }))
  }

  private static at(site: SiteId) {
    return PLACES.filter(place => place.site === site).map(place => ({ id: place.id, y: topOf(courseAt(BALANCE, place.metres)) }))
  }

  /** Whether the back wall is whole between two heights. */
  clear(site: SiteId, top: number, bottom: number): boolean {
    return PlacesScene.at(site).every(({ y }) => y > top || y + GAP.high < bottom)
  }

  /** Opens up whatever is near enough to see. */
  show(site: SiteId, floorY: number) {
    const near = PlacesScene.at(site)
      .filter(({ id, y }) => floorY < y + GAP.high && floorY > y - 9 && ROOMS[id]!.parts.every(part => this.models.has(part.file, part.name)))
      .slice(-GAPS)
    for (const [id, room] of this.shown) {
      if (near.some(each => each.id === id))
        continue
      this.group.remove(room.group)
      this.shown.delete(id)
    }
    this.shared.uGaps.value.forEach((gap, n) => {
      const place = near[n]
      if (place)
        gap.set(0, place.y, GAP.half, GAP.high)
      else
        gap.set(0, 0, 0, 0)
    })
    for (const { id, y } of near) {
      if (this.shown.has(id))
        continue
      const { parts, floor, size } = ROOMS[id]!
      const group = new THREE.Group()
      let train: THREE.Object3D | null = null
      for (const { file, name, drives } of parts) {
        const mesh = new THREE.Mesh(this.models.get(file, name), this.material)
        group.add(mesh)
        if (drives)
          train = mesh
      }
      group.scale.setScalar(size)
      group.position.set(0, y - floor * size, SHAFT.back - 0.1)
      const behind = this.behind.clone()
      behind.scale.setScalar(1 / size)
      behind.position.set(0, floor + 1.55 / size, -1.16 / size)
      group.add(behind)
      this.group.add(group)
      this.shown.set(id, { group, train, y })
    }
  }

  update(now: number) {
    for (const { train } of this.shown.values()) {
      if (!train)
        continue
      // Pulls in, waits, and pulls away.
      const t = (now / TRAIN_EVERY) % 1
      const x = t < 0.25 ? -TRACK * (1 - t * 4) ** 2 : t < 0.7 ? 0 : TRACK * 1.6 * ((t - 0.7) / 0.3) ** 2
      train.position.x = x + 3.2
    }
  }

  dispose() {
    this.behind.geometry.dispose()
    this.behind.material.dispose()
  }
}
