import type { Box, Floor, Room } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { PALETTE } from '../palette'
import { Sketch } from '../sketch'

/** How tall the walls are drawn: cut away well below the ceiling so the room reads from above. */
export const WALL_HEIGHT = 1.55
export const WALL_THICKNESS = 0.04

export interface RoomDrawing {
  group: THREE.Group
  /** The bedroom's hallway: a few faint construction lines until it opens. Other rooms have none. */
  openHallway: (open: boolean) => void
}

/** Lines drawn straight away, outside a sketch: grids and floor patterns. */
export function lines(points: number[], colour: string, opacity = 1): THREE.LineSegments {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colour, transparent: opacity < 1, opacity }))
}

/** Floor grid lines over a rectangle: minor every 0.1 m, major every 0.5 m. */
export function grid({ x0, x1, z0, z1 }: Floor): { minor: number[], major: number[] } {
  const minor: number[] = []
  const major: number[] = []
  const y = 0.001
  for (let step = Math.ceil(x0 * 10); step <= Math.floor(x1 * 10); step++)
    (step % 5 === 0 ? major : minor).push(step / 10, y, z0, step / 10, y, z1)
  for (let step = Math.ceil(z0 * 10); step <= Math.floor(z1 * 10); step++)
    (step % 5 === 0 ? major : minor).push(x0, y, step / 10, x1, y, step / 10)
  return { minor, major }
}

/** Graph paper beyond the house, so the drawing never ends in a hard edge. */
export function paper(): THREE.LineSegments {
  const points: number[] = []
  for (let step = -12; step <= 16; step += 0.25) {
    points.push(step, -0.004, -12, step, -0.004, 16)
    points.push(-12, -0.004, step, 16, -0.004, step)
  }
  return lines(points, PALETTE.gridMinor, 0.7)
}

export function floorMesh({ x0, x1, z0, z1 }: Floor, colour: string, y = 0): THREE.Mesh {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), new THREE.MeshBasicMaterial({ color: colour }))
  mesh.rotation.x = -Math.PI / 2
  mesh.position.set((x0 + x1) / 2, y, (z0 + z1) / 2)
  return mesh
}

/** Line pairs through a list of points in turn, for `Sketch.segments`. */
export function path(...points: [number, number, number][]): number[] {
  return points.slice(1).flatMap((point, index) => [...points[index]!, ...point])
}

/**
 * A room being furnished. `solid` is ordinary furniture; `ghost` is anything the track runs under, drawn see-through so
 * the cars never go missing; `wall` is the walls and what hangs on them.
 */
export class Kit {
  readonly solid = new Sketch()
  readonly ghost = new Sketch()
  readonly wall = new Sketch()
  readonly floor: Floor

  constructor(readonly room: Room) {
    this.floor = room.floors[0]!
  }

  all(id: string): Box[] {
    return this.room.obstacles.filter(box => box.id === id)
  }

  one(id: string): Box {
    const box = this.all(id)[0]
    if (!box)
      throw new Error(`No ${id} in the ${this.room.id}`)
    return box
  }

  /** A whole obstacle as a box, or part of its height. */
  block(id: string, colour: string, sketch = this.solid) {
    for (const box of this.all(id))
      sketch.box(box.x0, box.y0, box.z0, box.x1, box.y1, box.z1, colour)
  }

  /** The legs of something `onLegs`, solid whatever is over them. */
  legs(id: string) {
    this.block(`${id}-leg`, PALETTE.fillDark)
  }

  cylinder(x: number, y: number, z: number, top: number, bottom: number, height: number, colour: string, sketch = this.solid, sides = 14) {
    const geometry = new THREE.CylinderGeometry(top, bottom, height, sides)
    geometry.translate(x, y + height / 2, z)
    sketch.add(geometry, colour, 30)
  }

  ball(x: number, y: number, z: number, radius: number, colour: string, sketch = this.solid, outline: number | false = 8) {
    const geometry = new THREE.IcosahedronGeometry(radius, 1)
    geometry.translate(x, y, z)
    sketch.add(geometry, colour, outline)
  }

  /** A wheel or tyre standing on its edge, its axle along `x` or `z`. */
  wheel(x: number, y: number, z: number, radius: number, width: number, colour: string, axle: 'x' | 'z') {
    const geometry = new THREE.CylinderGeometry(radius, radius, width, 18)
    if (axle === 'x')
      geometry.rotateZ(Math.PI / 2)
    else
      geometry.rotateX(Math.PI / 2)
    geometry.translate(x, y, z)
    this.solid.add(geometry, colour, 30)
  }

  /** A picture frame on the back wall, or on the left one. */
  frame(wall: 'back' | 'left', from: number, to: number, y0: number, y1: number, colour: string = PALETTE.fillLight) {
    if (wall === 'back')
      this.wall.box(from, y0, 0, to, y1, 0.015, colour)
    else
      this.wall.box(0, y0, from, 0.015, y1, to, colour)
  }

  /** Little flags on a string from one point to another, sagging between. */
  bunting(from: [number, number, number], to: [number, number, number], flags: number) {
    const sag = 0.12
    const at = (t: number): [number, number, number] => [
      from[0] + (to[0] - from[0]) * t,
      from[1] + (to[1] - from[1]) * t - sag * 4 * t * (1 - t),
      from[2] + (to[2] - from[2]) * t,
    ]
    this.solid.segments(path(...Array.from({ length: flags + 1 }, (_, index) => at(index / flags))))
    for (let flag = 0; flag < flags; flag++) {
      const a = at((flag + 0.2) / flags)
      const b = at((flag + 0.8) / flags)
      const geometry = new THREE.BufferGeometry()
      const tip = [(a[0] + b[0]) / 2, Math.min(a[1], b[1]) - 0.11, (a[2] + b[2]) / 2]
      geometry.setAttribute('position', new THREE.Float32BufferAttribute([...a, ...b, ...tip, ...a, ...tip, ...b], 3))
      geometry.computeVertexNormals()
      this.solid.add(geometry, PALETTE.accents[flag % PALETTE.accents.length]!, false)
    }
  }

  build(): THREE.Group {
    const group = new THREE.Group()
    const see = (opacity: number) => new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity, depthWrite: false, side: THREE.DoubleSide })
    group.add(this.wall.build(see(0.4), new THREE.LineBasicMaterial({ color: PALETTE.edgeDim })))
    group.add(this.solid.build(
      new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }),
      new THREE.LineBasicMaterial({ color: PALETTE.edge }),
    ))
    const ghost = this.ghost.build(see(0.22), new THREE.LineBasicMaterial({ color: PALETTE.edgeDim }))
    // Over the cars, never hiding them.
    ghost.renderOrder = 5
    group.add(ghost)
    return group
  }
}

/** The two walls away from the camera, with the game's namesake along the bottom of each. */
export function plainWalls(kit: Kit) {
  const { x1, z1 } = kit.floor
  kit.wall.box(0, 0, -WALL_THICKNESS, x1, WALL_HEIGHT, 0, PALETTE.wall)
  kit.wall.box(-WALL_THICKNESS, 0, 0, 0, WALL_HEIGHT, z1, PALETTE.wall)
  kit.wall.box(0, 0, 0, x1, 0.07, 0.015, PALETTE.fillLight)
  kit.wall.box(0, 0, 0, 0.015, 0.07, z1, PALETTE.fillLight)
}

/** Glazed walls: sills, posts and bars, nothing solid. */
export function glassWalls(kit: Kit) {
  const { x1, z1 } = kit.floor
  const sill = 0.28
  kit.wall.box(0, 0, -WALL_THICKNESS, x1, sill, 0, PALETTE.wall)
  kit.wall.box(-WALL_THICKNESS, 0, 0, 0, sill, z1, PALETTE.wall)
  const bars: number[] = []
  for (let x = 0; x <= x1 + 0.01; x += x1 / 6)
    bars.push(...path([x, sill, 0], [x, WALL_HEIGHT, 0]))
  for (let z = 0; z <= z1 + 0.01; z += z1 / 6)
    bars.push(...path([0, sill, z], [0, WALL_HEIGHT, z]))
  for (const y of [0.9, WALL_HEIGHT])
    bars.push(...path([x1, y, 0], [0, y, 0], [0, y, z1]))
  kit.solid.segments(bars)
}

/** A picket fence round the two far sides. */
export function fences(kit: Kit) {
  const { x1, z1 } = kit.floor
  const height = 0.62
  const width = 0.09
  for (let x = 0.03; x + width <= x1; x += 0.15)
    kit.wall.box(x, 0, -WALL_THICKNESS, x + width, height + (Math.round(x * 100) % 2 ? 0.04 : 0), -WALL_THICKNESS / 2, PALETTE.fillLight)
  for (let z = 0.03; z + width <= z1; z += 0.15)
    kit.wall.box(-WALL_THICKNESS, 0, z, -WALL_THICKNESS / 2, height, z + width, PALETTE.fillLight)
  for (const y of [0.18, 0.46]) {
    kit.wall.box(0, y, -WALL_THICKNESS / 2, x1, y + 0.05, 0, PALETTE.fill)
    kit.wall.box(-WALL_THICKNESS / 2, y, 0, 0, y + 0.05, z1, PALETTE.fill)
  }
}
