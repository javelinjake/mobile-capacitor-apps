import type { Box, House } from '@ld/skirting-board-gp-core'
import * as THREE from 'three'
import { PALETTE } from './palette'
import { Sketch } from './sketch'

/** How tall the walls are drawn: cut away well below the ceiling so the room reads from above. */
const WALL_HEIGHT = 1.55
const WALL_THICKNESS = 0.04

export interface RoomDrawing {
  group: THREE.Group
  /** The hallway beyond the door: a few faint construction lines until it opens, then its floor, grid and walls. */
  openHallway: (open: boolean) => void
}

function find(house: House, id: string): Box {
  const box = house.obstacles.find(each => each.id === id)
  if (!box)
    throw new Error(`No ${id} in the house`)
  return box
}

/** Floor grid lines over a rectangle: minor every 0.1 m, major every 0.5 m. */
function grid(x0: number, x1: number, z0: number, z1: number): { minor: number[], major: number[] } {
  const minor: number[] = []
  const major: number[] = []
  const y = 0.001
  for (let step = Math.ceil(x0 * 10); step <= Math.floor(x1 * 10); step++) {
    const target = step % 5 === 0 ? major : minor
    target.push(step / 10, y, z0, step / 10, y, z1)
  }
  for (let step = Math.ceil(z0 * 10); step <= Math.floor(z1 * 10); step++) {
    const target = step % 5 === 0 ? major : minor
    target.push(x0, y, step / 10, x1, y, step / 10)
  }
  return { minor, major }
}

function lines(points: number[], colour: string, opacity = 1): THREE.LineSegments {
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(points, 3))
  return new THREE.LineSegments(geometry, new THREE.LineBasicMaterial({ color: colour, transparent: opacity < 1, opacity }))
}

function bed(sketch: Sketch, house: House) {
  const frame = find(house, 'bed')
  const { x0, x1, z0, z1, y0 } = frame
  const legs = house.obstacles.filter(box => box.id === 'bed-leg')
  for (const leg of legs)
    sketch.box(leg.x0, 0, leg.z0, leg.x1, leg.y1, leg.z1, PALETTE.fillDark)
  sketch.box(x0, y0, z0, x1, y0 + 0.08, z1, PALETTE.fill)
  sketch.box(x0 + 0.03, y0 + 0.08, z0 + 0.03, x1 - 0.03, frame.y1, z1 - 0.03, PALETTE.fillLight)
  // Headboard against the back wall, footboard at the front.
  sketch.box(x0, y0, z0, x1, 0.95, z0 + 0.05, PALETTE.fill)
  sketch.box(x0, y0, z1 - 0.04, x1, 0.62, z1, PALETTE.fill)
  // Pillow and a folded duvet edge.
  sketch.box(x0 + 0.15, frame.y1, z0 + 0.1, x1 - 0.15, frame.y1 + 0.08, z0 + 0.42, PALETTE.fillLight)
  sketch.box(x0 + 0.03, frame.y1, z0 + 0.95, x1 - 0.03, frame.y1 + 0.03, z0 + 1.15, PALETTE.fill)
  teddy(sketch, (x0 + x1) / 2 + 0.05, frame.y1, z0 + 0.7)
}

function teddy(sketch: Sketch, x: number, y: number, z: number) {
  const ball = (radius: number, cx: number, cy: number, cz: number) => {
    const geometry = new THREE.IcosahedronGeometry(radius, 1)
    geometry.translate(cx, cy, cz)
    sketch.add(geometry, PALETTE.fillLight, 8)
  }
  ball(0.14, x, y + 0.14, z)
  ball(0.1, x, y + 0.36, z + 0.02)
  ball(0.04, x - 0.08, y + 0.44, z)
  ball(0.04, x + 0.08, y + 0.44, z)
  ball(0.05, x - 0.15, y + 0.16, z + 0.06)
  ball(0.05, x + 0.15, y + 0.16, z + 0.06)
  ball(0.06, x - 0.08, y + 0.05, z + 0.13)
  ball(0.06, x + 0.08, y + 0.05, z + 0.13)
}

function nightstand(sketch: Sketch, house: House) {
  const box = find(house, 'nightstand')
  sketch.box(box.x0, 0, box.z0, box.x1, box.y1, box.z1, PALETTE.fill)
  // Two drawer fronts.
  const front = box.z1 + 0.003
  sketch.segments([
    box.x0 + 0.03,
    0.2,
    front,
    box.x1 - 0.03,
    0.2,
    front,
    box.x0 + 0.03,
    0.38,
    front,
    box.x1 - 0.03,
    0.38,
    front,
  ])
  const cx = (box.x0 + box.x1) / 2
  const cz = (box.z0 + box.z1) / 2
  const base = new THREE.CylinderGeometry(0.07, 0.09, 0.03, 12)
  base.translate(cx, box.y1 + 0.015, cz)
  sketch.add(base, PALETTE.fillLight)
  const stem = new THREE.CylinderGeometry(0.012, 0.012, 0.28, 6)
  stem.translate(cx, box.y1 + 0.17, cz)
  sketch.add(stem, PALETTE.fillLight, false)
  const shade = new THREE.CylinderGeometry(0.07, 0.13, 0.17, 12, 1, true)
  shade.translate(cx, box.y1 + 0.38, cz)
  sketch.add(shade, PALETTE.fillLight)
}

function onLegs(sketch: Sketch, house: House, id: string, colour: string) {
  const top = find(house, id)
  for (const leg of house.obstacles.filter(box => box.id === `${id}-leg`))
    sketch.box(leg.x0, 0, leg.z0, leg.x1, leg.y1, leg.z1, PALETTE.fillDark)
  sketch.box(top.x0, top.y0, top.z0, top.x1, top.y1, top.z1, colour)
  return top
}

function desk(sketch: Sketch, house: House) {
  const top = onLegs(sketch, house, 'desk', PALETTE.fill)
  // A drawer unit under the left end, a pot of pencils and a stack of books on top.
  sketch.box(top.x0 + 0.05, 0.42, top.z0 + 0.03, top.x0 + 0.45, top.y0, top.z1 - 0.05, PALETTE.fillDark)
  const pot = new THREE.CylinderGeometry(0.04, 0.04, 0.11, 10)
  pot.translate(top.x1 - 0.25, top.y1 + 0.055, top.z0 + 0.2)
  sketch.add(pot, PALETTE.fillLight)
  sketch.segments([
    top.x1 - 0.26,
    top.y1 + 0.11,
    top.z0 + 0.2,
    top.x1 - 0.28,
    top.y1 + 0.2,
    top.z0 + 0.19,
    top.x1 - 0.24,
    top.y1 + 0.11,
    top.z0 + 0.21,
    top.x1 - 0.22,
    top.y1 + 0.21,
    top.z0 + 0.22,
  ])
  sketch.box(top.x0 + 0.55, top.y1, top.z0 + 0.12, top.x0 + 0.85, top.y1 + 0.05, top.z0 + 0.36, PALETTE.fillLight)
  sketch.box(top.x0 + 0.57, top.y1 + 0.05, top.z0 + 0.14, top.x0 + 0.83, top.y1 + 0.09, top.z0 + 0.34, PALETTE.fill)
}

function chair(sketch: Sketch, house: House) {
  const seat = onLegs(sketch, house, 'chair', PALETTE.fillLight)
  // Back rest on the side away from the desk.
  sketch.box(seat.x0, seat.y1, seat.z1 - 0.04, seat.x1, seat.y1 + 0.42, seat.z1, PALETTE.fill)
}

function walls(sketch: Sketch, house: House) {
  const { bedroom, hallway } = house.floors
  const { door } = house
  const back = (x0: number, x1: number) => sketch.box(x0, 0, -WALL_THICKNESS, x1, WALL_HEIGHT, 0, PALETTE.wall)
  back(bedroom.x0, bedroom.x1)
  sketch.box(-WALL_THICKNESS, 0, 0, 0, WALL_HEIGHT, door.z0, PALETTE.wall)
  sketch.box(-WALL_THICKNESS, 0, door.z1, 0, WALL_HEIGHT, bedroom.z1, PALETTE.wall)
  // Skirting boards, the game's namesake: a low strip along each wall inside the bedroom.
  sketch.box(0, 0, 0, bedroom.x1, 0.07, 0.015, PALETTE.fillLight)
  sketch.box(0, 0, 0, 0.015, 0.07, door.z0, PALETTE.fillLight)
  sketch.box(0, 0, door.z1, 0.015, 0.07, bedroom.z1, PALETTE.fillLight)
  window(sketch)
  poster(sketch, hallway.x1)
}

/** The window on the back wall above the desk, with its bars and curtains drawn in line. */
function window(sketch: Sketch) {
  const x0 = 2.35
  const x1 = 3.45
  const y0 = 0.85
  const y1 = 1.45
  const z = 0.002
  const mid = (x0 + x1) / 2
  sketch.segments([
    x0,
    y0,
    z,
    x1,
    y0,
    z,
    x1,
    y0,
    z,
    x1,
    y1,
    z,
    x1,
    y1,
    z,
    x0,
    y1,
    z,
    x0,
    y1,
    z,
    x0,
    y0,
    z,
    mid,
    y0,
    z,
    mid,
    y1,
    z,
    x0,
    (y0 + y1) / 2,
    z,
    x1,
    (y0 + y1) / 2,
    z,
  ])
  sketch.box(x0 - 0.04, y0 - 0.04, 0, x1 + 0.04, y0, 0.06, PALETTE.fillLight)
  for (const side of [x0 - 0.12, x1 + 0.02]) {
    const folds: number[] = []
    for (let fold = 0; fold <= 4; fold++) {
      const x = side + fold * 0.025
      folds.push(x, y1 + 0.06, 0.02, x + (fold % 2 ? 0.01 : -0.01), y0 - 0.1, 0.03)
    }
    sketch.segments(folds)
  }
}

/** A chequered flag on the left wall. */
function poster(sketch: Sketch, x: number) {
  const z0 = 0.55
  const y0 = 0.85
  const size = 0.06
  const points: number[] = []
  for (let row = 0; row <= 4; row++)
    points.push(x + 0.002, y0 + row * size, z0, x + 0.002, y0 + row * size, z0 + 6 * size)
  for (let column = 0; column <= 6; column++)
    points.push(x + 0.002, y0, z0 + column * size, x + 0.002, y0 + 4 * size, z0 + column * size)
  sketch.segments(points)
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 6; column++) {
      if ((row + column) % 2 === 0)
        sketch.box(x, y0 + row * size, z0 + column * size, x + 0.004, y0 + (row + 1) * size, z0 + (column + 1) * size, PALETTE.edgeDim, false)
    }
  }
}

/** The bedroom drawn in blueprint style: dark filled shapes with crisp edges, on a gridded floor. */
export function drawRoom(house: House): RoomDrawing {
  const group = new THREE.Group()
  const { bedroom, hallway } = house.floors

  // Graph paper beyond the house, so the drawing never ends in a hard edge.
  const paper: number[] = []
  for (let step = -12; step <= 16; step += 0.25) {
    paper.push(step, -0.004, -12, step, -0.004, 16)
    paper.push(-12, -0.004, step, 16, -0.004, step)
  }
  group.add(lines(paper, PALETTE.gridMinor, 0.7))

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(bedroom.x1 - bedroom.x0, bedroom.z1 - bedroom.z0), new THREE.MeshBasicMaterial({ color: PALETTE.floor }))
  floor.rotation.x = -Math.PI / 2
  floor.position.set((bedroom.x0 + bedroom.x1) / 2, 0, (bedroom.z0 + bedroom.z1) / 2)
  group.add(floor)
  const bedroomGrid = grid(bedroom.x0, bedroom.x1, bedroom.z0, bedroom.z1)
  group.add(lines(bedroomGrid.minor, PALETTE.gridMinor), lines(bedroomGrid.major, PALETTE.gridMajor))

  // Walls are see-through: the hallway and cars behind them stay in view.
  const wallSketch = new Sketch()
  walls(wallSketch, house)
  const wallFill = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, depthWrite: false })
  const wallEdge = new THREE.LineBasicMaterial({ color: PALETTE.edgeDim })
  group.add(wallSketch.build(wallFill, wallEdge))

  const sketch = new Sketch()
  bed(sketch, house)
  nightstand(sketch, house)
  desk(sketch, house)
  chair(sketch, house)
  const fill = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 })
  const edge = new THREE.LineBasicMaterial({ color: PALETTE.edge })
  group.add(sketch.build(fill, edge))

  // The hallway is drawn twice, as a faint plan and in full, and one or the other is shown. Nothing fades: changing a
  // material while racing rebuilds its shader.
  const hallGrid = grid(hallway.x0, hallway.x1, hallway.z0, hallway.z1)
  const plan = new THREE.Group()
  plan.add(lines(hallGrid.major, PALETTE.gridMajor, 0.35))
  const hall = new THREE.Group()
  const hallFloor = new THREE.Mesh(new THREE.PlaneGeometry(hallway.x1 - hallway.x0, hallway.z1 - hallway.z0), new THREE.MeshBasicMaterial({ color: PALETTE.floor }))
  hallFloor.rotation.x = -Math.PI / 2
  hallFloor.position.set((hallway.x0 + hallway.x1) / 2, -0.001, (hallway.z0 + hallway.z1) / 2)
  const hallWalls = new Sketch()
    .box(hallway.x0, 0, -WALL_THICKNESS, hallway.x1, WALL_HEIGHT, 0, PALETTE.wall)
    .box(hallway.x0 - WALL_THICKNESS, 0, 0, hallway.x0, WALL_HEIGHT, hallway.z1, PALETTE.wall)
    .build(wallFill, wallEdge)
  hall.add(hallFloor, lines(hallGrid.minor, PALETTE.gridMinor), lines(hallGrid.major, PALETTE.gridMajor), hallWalls)
  group.add(plan, hall)

  const openHallway = (open: boolean) => {
    plan.visible = !open
    hall.visible = open
  }
  openHallway(false)
  return { group, openHallway }
}
