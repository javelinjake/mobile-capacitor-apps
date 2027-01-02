import type { Models } from './models'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import * as THREE from 'three'
import { COURSE, LIFT, SHAFT, topOf } from './layout'
import { ease } from './people'

/** Courses ahead of the floor that are in view. */
const AHEAD = 11
const IN_THE_GROUND = 0.4
const IN_THE_AIR = 0.95
/** Seconds a find is held up for, and how long it takes to come up and to go. */
const RISE = 0.35
const HELD = 1.7
const GOES = 0.35

interface Buried { find: string, holder: THREE.Group }

/** Things in the ground ahead, half showing in the cut face, and the one just dug up, held up to look at. */
export class Finds {
  readonly group = new THREE.Group()
  private readonly buried = new Map<number, Buried>()
  private readonly up: THREE.Mesh
  private showing: { left: number, from: THREE.Vector3, size: number } | null = null

  constructor(private readonly models: Models, private readonly material: THREE.Material) {
    this.up = new THREE.Mesh(undefined, material)
    this.up.visible = false
    this.up.castShadow = true
    this.up.frustumCulled = false
    this.group.add(this.up)
  }

  private static sizeFor(geometry: THREE.BufferGeometry, across: number): number {
    const size = geometry.boundingBox!.getSize(new THREE.Vector3())
    return across / Math.max(size.x, size.y, size.z)
  }

  private place(course: number): { x: number, lean: number, turn: number } {
    const rng = createRng(hashSeed('buried', course))
    return { x: SHAFT.left + 0.5 + rng.next() * (SHAFT.right - SHAFT.left - 0.9), lean: (rng.next() - 0.5) * 1.1, turn: (rng.next() - 0.5) * 0.9 }
  }

  /** Puts what is in the ground ahead where it can be seen. */
  show(course: number, last: number, findAt: (course: number) => string | null) {
    for (const [at, { holder }] of this.buried) {
      if (at < course || at > course + AHEAD) {
        this.group.remove(holder)
        this.buried.delete(at)
      }
    }
    for (let at = course; at <= Math.min(last - 1, course + AHEAD); at++) {
      const find = findAt(at)
      const there = this.buried.get(at)
      if (there?.find === find || (!there && !find))
        continue
      if (there) {
        this.group.remove(there.holder)
        this.buried.delete(at)
      }
      if (!find || !this.models.has('finds', find))
        continue
      const geometry = this.models.get('finds', find)
      const mesh = new THREE.Mesh(geometry, this.material)
      const size = Finds.sizeFor(geometry, IN_THE_GROUND)
      const middle = geometry.boundingBox!.getCenter(new THREE.Vector3())
      const { x, lean, turn } = this.place(at)
      const holder = new THREE.Group()
      mesh.position.copy(middle).multiplyScalar(-size)
      mesh.scale.setScalar(size)
      holder.add(mesh)
      holder.position.set(x, topOf(at) - COURSE / 2, 0.03)
      holder.rotation.set(0.15, turn, lean)
      this.group.add(holder)
      this.buried.set(at, { find, holder })
    }
  }

  /** Holds up what has just come out of a course. */
  dugUp(course: number, find: string) {
    if (!this.models.has('finds', find))
      return
    const geometry = this.models.get('finds', find)
    this.up.geometry = geometry
    this.up.visible = true
    this.showing = { left: RISE + HELD + GOES, from: new THREE.Vector3(this.place(course).x, topOf(course), 0), size: Finds.sizeFor(geometry, IN_THE_AIR) }
  }

  isShowing(): boolean {
    return this.showing !== null
  }

  update(seconds: number, now: number, floorY: number) {
    if (!this.showing)
      return
    this.showing.left -= seconds
    const { left, from, size } = this.showing
    if (left <= 0) {
      this.showing = null
      this.up.visible = false
      return
    }
    const age = RISE + HELD + GOES - left
    const rise = ease(Math.min(1, age / RISE))
    const goes = ease(Math.max(0, 1 - left / GOES))
    const held = new THREE.Vector3(0.1, floorY + 1.95, 0.5)
    const at = from.clone().lerp(held, rise).lerp(new THREE.Vector3(LIFT.x, floorY + 2.6, LIFT.z), goes)
    at.y += Math.sin(now * 2.6) * 0.03
    const scale = size * (0.3 + rise * 0.7 + Math.sin(Math.min(1, age / RISE) * Math.PI) * 0.25) * (1 - goes * 0.9)
    this.up.rotation.set(0.2, Math.sin(now * 1.5) * 0.9, 0)
    this.up.scale.setScalar(scale)
    const middle = this.up.geometry.boundingBox!.getCenter(new THREE.Vector3()).multiplyScalar(scale).applyEuler(this.up.rotation)
    this.up.position.copy(at).sub(middle)
  }

  /** Where the one held up is. */
  where(floorY: number): THREE.Vector3 {
    return new THREE.Vector3(0.1, floorY + 1.95, 0.5)
  }
}
