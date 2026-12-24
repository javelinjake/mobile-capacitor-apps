import type { Floor, RoomId } from '@ld/skirting-board-gp-core'
import { path } from './kit'

const Y = 0.001

/** Boards running along `x` (or `z`), with staggered joins. */
function boards({ x0, x1, z0, z1 }: Floor, width: number, along: 'x' | 'z'): number[] {
  const points: number[] = []
  const [from, to, start, end] = along === 'x' ? [x0, x1, z0, z1] : [z0, z1, x0, x1]
  const put = (a: number, across: number, b: number, acrossB: number) => along === 'x' ? points.push(a, Y, across, b, Y, acrossB) : points.push(across, Y, a, acrossB, Y, b)
  let row = 0
  for (let across = start; across <= end + 0.001; across += width) {
    put(from, across, to, across)
    for (let join = from + 0.35 + (row % 3) * 0.4; join < to; join += 1.2) {
      if (across + width <= end + 0.001)
        put(join, across, join, across + width)
    }
    row++
  }
  return points
}

function tiles({ x0, x1, z0, z1 }: Floor, size: number): number[] {
  const points: number[] = []
  for (let x = x0; x <= x1 + 0.001; x += size)
    points.push(x, Y, z0, x, Y, z1)
  for (let z = z0; z <= z1 + 0.001; z += size)
    points.push(x0, Y, z, x1, Y, z)
  return points
}

/** Tufts of grass, laid out by arithmetic so they are the same every time. */
function grass({ x0, x1, z0, z1 }: Floor): number[] {
  const points: number[] = []
  let index = 0
  for (let x = x0 + 0.1; x < x1; x += 0.24) {
    for (let z = z0 + 0.1; z < z1; z += 0.24) {
      const dx = ((index * 37) % 17) / 17 * 0.16
      const dz = ((index * 53) % 19) / 19 * 0.16
      const px = x + dx
      const pz = z + dz
      points.push(...path([px, Y, pz], [px - 0.015, 0.05, pz]), ...path([px, Y, pz], [px + 0.02, 0.045, pz]))
      index++
    }
  }
  return points
}

/** Short boards laid in a zigzag. */
function parquet({ x0, x1, z0, z1 }: Floor): number[] {
  const points: number[] = []
  const size = 0.3
  let row = 0
  for (let x = x0; x < x1 - 0.01; x += size, row++) {
    let column = 0
    for (let z = z0; z < z1 - 0.01; z += size, column++) {
      const right = Math.min(x + size, x1)
      const near = Math.min(z + size, z1)
      points.push(x, Y, z, right, Y, z, x, Y, z, x, Y, near)
      for (let line = 1; line < 3; line++) {
        const step = line * size / 3
        if ((row + column) % 2 === 0 && x + step < x1)
          points.push(x + step, Y, z, x + step, Y, near)
        else if ((row + column) % 2 === 1 && z + step < z1)
          points.push(x, Y, z + step, right, Y, z + step)
      }
    }
  }
  return points
}

/** What each room's floor is laid with, as line pairs. The bedroom keeps its graph paper. */
export function floorPattern(room: RoomId, floor: Floor): number[] {
  switch (room) {
    case 'kitchen':
      return tiles(floor, 0.4)
    case 'conservatory':
      return tiles(floor, 0.5)
    case 'garage':
      return tiles(floor, 1.2)
    case 'bathroom':
      return tiles(floor, 0.2)
    case 'utility':
      return tiles(floor, 0.4)
    case 'playroom':
      return tiles(floor, 0.65)
    case 'cellar':
      return tiles(floor, 0.6)
    case 'shed':
      return boards(floor, 0.26, 'z')
    case 'terrace':
      return boards(floor, 0.12, 'x')
    case 'garden':
      return grass(floor)
    case 'club':
      return parquet(floor)
    case 'loft':
      return boards(floor, 0.3, 'z')
    case 'landing':
    case 'hall':
      return boards(floor, 0.16, 'x')
    default:
      return boards(floor, 0.2, 'x')
  }
}
