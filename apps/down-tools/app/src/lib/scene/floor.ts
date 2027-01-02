import type { GroundUniforms } from './ground-shader'
import type { Mood } from './materials'
import type { Slab } from './slabs'
import * as THREE from 'three'
import { groundMaterial } from './ground-shader'
import { topOf } from './layout'
import { breakUp, slabsGeometry } from './slabs'

const GONE = 2
/** How cracked a piece shows before it goes. */
const CRACKED = 1

export interface FloorSpot { x: number, z: number, course: number }

/**
 * The ground being dug: the course on top, in pieces that crack and go one at a time, and the whole one under it. When
 * the last piece has gone the one below becomes the top.
 */
export class Floor {
  readonly slabs: Slab[]
  readonly group = new THREE.Group()
  private readonly layers: { mesh: THREE.Mesh, cells: { value: Float32Array }, top: { value: number } }[]
  private readonly geometry: THREE.BufferGeometry
  private course = 0
  /** Pieces that have gone from the top course. */
  private gone = new Set<number>()
  /** Where he is digging, which decides what goes next. */
  private aim = { x: 0, z: -0.5 }

  constructor(pieces: number, shared: GroundUniforms, mood: Mood) {
    this.slabs = breakUp(pieces, 7)
    this.geometry = slabsGeometry(this.slabs)
    this.layers = [0, 1].map((down) => {
      const cells = { value: new Float32Array(pieces) }
      const top = { value: topOf(down) }
      const mesh = new THREE.Mesh(this.geometry, groundMaterial(shared, mood, { uCells: cells, uTop: top }))
      mesh.receiveShadow = true
      mesh.frustumCulled = false
      this.group.add(mesh)
      return { mesh, cells, top }
    })
    this.place()
  }

  aimAt(x: number, z: number) {
    this.aim = { x, z }
  }

  /** The piece that goes next: the nearest one left to where he is digging, and how far through it he is. */
  next(): number {
    let best = -1
    let least = Number.POSITIVE_INFINITY
    this.slabs.forEach((slab, n) => {
      if (this.gone.has(n))
        return
      // What is in front of him goes before what is behind.
      const far = Math.hypot(slab.x - this.aim.x, slab.z - this.aim.z) + (slab.z < this.aim.z - 0.3 ? 0.35 : 0)
      if (far < least) {
        least = far
        best = n
      }
    })
    return best
  }

  /** Whether the ground at a spot has gone down to the next course. */
  isGone(x: number, z: number): boolean {
    return this.gone.has(this.slabAt(x, z))
  }

  slabAt(x: number, z: number): number {
    let best = 0
    let least = Number.POSITIVE_INFINITY
    this.slabs.forEach((slab, n) => {
      const far = (slab.x - x) ** 2 + (slab.z - z) ** 2
      if (far < least) {
        least = far
        best = n
      }
    })
    return best
  }

  /** How high the ground is at a spot. */
  height(x: number, z: number): number {
    return topOf(this.course + (this.isGone(x, z) ? 1 : 0))
  }

  /** Shows the floor `share` of the way through a course. `broke` hears about each piece as it goes. */
  set(course: number, share: number, broke: (spot: FloorSpot) => void) {
    if (course !== this.course) {
      // Whatever was left of the old course goes now, unless it is a jump to somewhere else altogether.
      if (course === this.course + 1)
        this.breakTo(this.slabs.length, broke)
      this.course = course
      this.gone = new Set()
      for (const { cells } of this.layers)
        cells.value.fill(0)
      this.place()
    }
    const through = share * this.slabs.length
    this.breakTo(Math.min(this.slabs.length - 1, Math.floor(through)), broke)
    const top = this.layers[0]!.cells.value
    for (let n = 0; n < top.length; n++)
      top[n] = this.gone.has(n) ? GONE : 0
    const going = this.next()
    if (going >= 0)
      top[going] = Math.min(CRACKED, 0.15 + (through % 1))
  }

  private breakTo(count: number, broke: (spot: FloorSpot) => void) {
    while (this.gone.size < count) {
      const which = this.next()
      if (which < 0)
        return
      this.gone.add(which)
      const { x, z } = this.slabs[which]!
      broke({ x, z, course: this.course })
    }
  }

  private place() {
    this.layers.forEach(({ mesh, top }, down) => {
      top.value = topOf(this.course + down)
      mesh.position.y = top.value
    })
  }

  dispose() {
    this.geometry.dispose()
    for (const { mesh } of this.layers)
      (mesh.material as THREE.Material).dispose()
  }
}
