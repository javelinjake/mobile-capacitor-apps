import type { Shaft } from './layout'
import * as THREE from 'three'
import { COURSE, DAVES, SHAFT } from './layout'

/** How far the walls are drawn above and below the floor, in courses. */
const UP = 30
const DOWN = 13
/** Rows to a course. */
const ROWS = 2

/** What a strip of wall belongs to, so the shader can fold up the rest: see `aHold` in `ground-shader.ts`. */
const HOLD = { always: 0, underYou: 1, yourShaft: 2, underDave: 3, davesShaft: 4, davesFloor: 5 } as const

class Strips {
  readonly places: number[] = []
  readonly ways: number[] = []
  readonly holds: number[] = []
  readonly order: number[] = []

  /** A wall `along` a line on the plan, from left to right as it is looked at. */
  wall(along: readonly [x: number, z: number][], way: readonly [number, number, number], hold: number) {
    const rows = (UP + DOWN) * ROWS
    const first = this.holds.length
    for (let row = 0; row <= rows; row++) {
      const y = UP * COURSE - row * COURSE / ROWS
      for (const [x, z] of along) {
        this.places.push(x, y, z)
        this.ways.push(...way)
        this.holds.push(hold)
      }
    }
    this.join(first, rows, along.length)
  }

  floor(shaft: Shaft, hold: number) {
    const across = 8
    const deep = 8
    const first = this.holds.length
    for (let row = 0; row <= deep; row++) {
      for (let n = 0; n <= across; n++) {
        this.places.push(THREE.MathUtils.lerp(shaft.left, shaft.right, n / across), 0, THREE.MathUtils.lerp(shaft.back, 0, row / deep))
        this.ways.push(0, 1, 0)
        this.holds.push(hold)
      }
    }
    this.join(first, deep, across + 1)
  }

  private join(first: number, rows: number, wide: number) {
    for (let row = 0; row < rows; row++) {
      for (let n = 0; n + 1 < wide; n++) {
        const a = first + row * wide + n
        const b = a + wide
        this.order.push(a, b, a + 1, b, b + 1, a + 1)
      }
    }
  }
}

function across(from: number, to: number, z: number, steps: number, ease = 1): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, n) => [THREE.MathUtils.lerp(from, to, ease === 1 ? n / steps : (n / steps) ** ease), z])
}

function back(x: number, from: number, to: number, steps: number): [number, number][] {
  return Array.from({ length: steps + 1 }, (_, n) => [x, THREE.MathUtils.lerp(from, to, n / steps)])
}

/** Every wall there is, as one shape: the cut face of the ground, and the insides of your shaft and Dave's. */
export function buildWalls(): THREE.BufferGeometry {
  const strips = new Strips()
  const front = [0, 0, 1] as const
  strips.wall(across(SHAFT.left, -8, 0, 16, 1.6).reverse(), front, HOLD.always)
  strips.wall(across(SHAFT.right, DAVES.left, 0, 3), front, HOLD.always)
  strips.wall(across(DAVES.right, 9, 0, 14, 1.6), front, HOLD.always)
  strips.wall(across(SHAFT.left, SHAFT.right, 0, 18), front, HOLD.underYou)
  strips.wall(across(DAVES.left, DAVES.right, 0, 7), front, HOLD.underDave)
  for (const [shaft, hold, wide, deep] of [[SHAFT, HOLD.yourShaft, 18, 14], [DAVES, HOLD.davesShaft, 7, 8]] as const) {
    strips.wall(back(shaft.left, 0, shaft.back, deep), [1, 0, 0], hold)
    strips.wall(across(shaft.left, shaft.right, shaft.back, wide), front, hold)
    strips.wall(back(shaft.right, shaft.back, 0, deep), [-1, 0, 0], hold)
  }
  strips.floor(DAVES, HOLD.davesFloor)
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(strips.places, 3))
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(strips.ways, 3))
  geometry.setAttribute('aHold', new THREE.Float32BufferAttribute(strips.holds, 1))
  geometry.setIndex(strips.order)
  return geometry
}

/** Moves the walls with the floor, a whole course at a time, so the corners never swim. */
export function placeWalls(walls: THREE.Object3D, floorY: number) {
  walls.position.y = Math.min(0, Math.round(floorY / COURSE) * COURSE)
}
