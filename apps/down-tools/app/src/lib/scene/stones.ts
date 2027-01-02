import type { SiteId } from '@ld/down-tools-core'
import type { Floor } from './floor'
import type { Models } from './models'
import { createRng, hashSeed } from '@ld/utils/random/rng'
import * as THREE from 'three'
import { COURSE, DAVES, SHAFT, topOf } from './layout'
import { stratumAt } from './strata'

/** Courses above and below the floor that have stones in. */
const ABOVE = 22
const BELOW = 11
const EACH = 260

type Shape = 'stone0' | 'stone1' | 'stone2' | 'crystals0' | 'crystals1'
const SHAPES: readonly Shape[] = ['stone0', 'stone1', 'stone2', 'crystals0', 'crystals1']

interface Stone {
  shape: Shape
  matrix: THREE.Matrix4
  colour: THREE.Color
  /** Only there while the hole has, or has not, got this far; or until its piece of the floor goes. */
  when: 'always' | 'dug' | 'undug' | 'daves' | 'davesUndug'
  /** The piece of floor it sits on. */
  slab?: number
}

/** Stones and crystals sticking out of the walls and the floor: the same ones in the same places every time you pass. */
export class Stones {
  readonly group = new THREE.Group()
  private readonly meshes: Record<Shape, THREE.InstancedMesh>
  private readonly courses = new Map<number, Stone[]>()
  private site: SiteId = 'garden'

  constructor(models: Models, material: THREE.Material, private readonly floor: Floor) {
    this.meshes = Object.fromEntries(SHAPES.map((shape) => {
      const mesh = new THREE.InstancedMesh(models.get('bits', shape), material, EACH)
      mesh.setColorAt(0, new THREE.Color(1, 1, 1))
      mesh.count = 0
      mesh.frustumCulled = false
      mesh.castShadow = mesh.receiveShadow = true
      this.group.add(mesh)
      return [shape, mesh]
    })) as Record<Shape, THREE.InstancedMesh>
  }

  show(site: SiteId, course: number, daves: number) {
    if (site !== this.site) {
      this.site = site
      this.courses.clear()
    }
    for (const kept of this.courses.keys()) {
      if (kept < course - ABOVE || kept > course + BELOW)
        this.courses.delete(kept)
    }
    const counts = Object.fromEntries(SHAPES.map(shape => [shape, 0])) as Record<Shape, number>
    for (let each = Math.max(0, course - ABOVE); each <= course + BELOW; each++) {
      let stones = this.courses.get(each)
      if (!stones) {
        stones = this.make(each)
        this.courses.set(each, stones)
      }
      for (const stone of stones) {
        const dug = each < course || (each === course && stone.slab !== undefined && this.floor.isGone(this.floor.slabs[stone.slab]!.x, this.floor.slabs[stone.slab]!.z))
        const there = stone.when === 'always' || (stone.when === 'dug' && dug) || (stone.when === 'undug' && !dug) || (stone.when === 'daves' && each < daves) || (stone.when === 'davesUndug' && each >= daves)
        // What is on top of a course that has not been reached is still buried.
        if (!there || (stone.slab !== undefined && each > course + 1) || counts[stone.shape] >= EACH)
          continue
        const at = counts[stone.shape]++
        this.meshes[stone.shape].setMatrixAt(at, stone.matrix)
        this.meshes[stone.shape].setColorAt(at, stone.colour)
      }
    }
    for (const shape of SHAPES) {
      const mesh = this.meshes[shape]
      mesh.count = counts[shape]
      mesh.instanceMatrix.needsUpdate = true
      mesh.instanceColor!.needsUpdate = true
    }
  }

  private make(course: number): Stone[] {
    const rng = createRng(hashSeed(this.site, 'stones', course))
    const stratum = stratumAt(this.site, course)
    const bits = new THREE.Color(stratum.bits).lerp(new THREE.Color(stratum.main), stratum.crystals ? 0 : 0.35)
    const pose = new THREE.Object3D()
    const between = (from: number, to: number) => from + rng.next() * (to - from)
    const top = topOf(course)
    const made: Stone[] = []
    const add = (when: Stone['when'], x: number, y: number, z: number, lean: THREE.Vector3, size: number, slab?: number) => {
      const crystal = stratum.crystals && rng.next() < 0.6
      const shape: Shape = crystal ? rng.pick(['crystals0', 'crystals1'] as const) : rng.pick(['stone0', 'stone1', 'stone2'] as const)
      pose.position.set(x, y, z)
      pose.scale.setScalar(size * (crystal ? 2.1 : 1))
      // A crystal grows out of what it is stuck to. A stone just lies there.
      pose.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), lean)
      pose.rotateY(rng.next() * 6.3)
      if (!crystal)
        pose.rotateX(between(-0.6, 0.6))
      pose.updateMatrix()
      const shade = between(0.75, 1.15)
      made.push({ shape, matrix: pose.matrix.clone(), colour: bits.clone().multiplyScalar(shade), when, slab })
    }
    const size = () => between(0.022, 0.055)
    const row = () => top - between(0.06, COURSE - 0.06)
    for (let n = 0; n < stratum.stones; n++) {
      const where = rng.next()
      if (where < 0.30)
        add('dug', between(SHAFT.left, SHAFT.right), row(), SHAFT.back + 0.02, new THREE.Vector3(0, 0, 1), size() * 1.25)
      else if (where < 0.42)
        add('dug', SHAFT.left + 0.01, row(), between(SHAFT.back, -0.3), new THREE.Vector3(1, 0, 0), size())
      else if (where < 0.50)
        add('dug', SHAFT.right - 0.01, row(), between(SHAFT.back, -0.3), new THREE.Vector3(-1, 0, 0), size())
      else if (where < 0.66)
        add('undug', between(SHAFT.left, SHAFT.right), row(), 0.01, new THREE.Vector3(0, 0, 1), size())
      else if (where < 0.78)
        add('always', between(-2.2, SHAFT.left - 0.05), row(), 0.01, new THREE.Vector3(0, 0, 1), size())
      else if (where < 0.86)
        add('davesUndug', between(DAVES.left, DAVES.right), row(), 0.01, new THREE.Vector3(0, 0, 1), size())
      else
        add('always', between(DAVES.right + 0.05, 3.6), row(), 0.01, new THREE.Vector3(0, 0, 1), size())
      if (n % 2 === 0) {
        const slab = rng.int(0, this.floor.slabs.length - 1)
        const { x, z } = this.floor.slabs[slab]!
        add('undug', x + between(-0.12, 0.12), top, z + between(-0.12, 0.12), new THREE.Vector3(0, 1, 0), size(), slab)
      }
    }
    return made
  }

  dispose() {
    for (const mesh of Object.values(this.meshes))
      mesh.dispose()
  }
}
