import type { Field, Flock } from '../flock/types'
import { zoneAt } from '../flock/crossings'
import { lastZone } from '../flock/flock'

/** Sheep that are together: close enough that pushing one moves the rest. */
export interface Group {
  sheep: number[]
  x: number
  y: number
}

/** Sheep this close count as together. */
const TOGETHER = 38

/**
 * The groups furthest from home: the sheep past the most walls, which have to come first. Found by filling squares, the
 * way a paint tin fills a shape, so it is quick for three hundred.
 */
export function groupsToFetch(flock: Flock, field: Field): Group[] {
  const zone = lastZone(flock, field)
  const columns = Math.ceil(field.width / TOGETHER) + 1
  const squares = new Map<number, number[]>()
  for (let i = 0; i < flock.count; i++) {
    if (flock.home[i] || zoneAt(field, flock.y[i]) !== zone)
      continue
    const square = Math.floor(flock.y[i] / TOGETHER) * columns + Math.floor(flock.x[i] / TOGETHER)
    const there = squares.get(square)
    if (there)
      there.push(i)
    else
      squares.set(square, [i])
  }

  const groups: Group[] = []
  for (const start of [...squares.keys()]) {
    if (!squares.has(start))
      continue
    const sheep: number[] = []
    const toFill = [start]
    while (toFill.length > 0) {
      const square = toFill.pop()!
      const there = squares.get(square)
      if (!there)
        continue
      squares.delete(square)
      sheep.push(...there)
      for (const row of [-columns, 0, columns])
        toFill.push(square + row - 1, square + row, square + row + 1)
    }
    const x = sheep.reduce((sum, i) => sum + flock.x[i], 0) / sheep.length
    const y = sheep.reduce((sum, i) => sum + flock.y[i], 0) / sheep.length
    groups.push({ sheep, x, y })
  }
  return groups
}

/** How far out a group reaches to each side of the way it is going. */
export function widthOf(group: Group, flock: Flock, dx: number, dy: number): number {
  let side = 0
  for (const i of group.sheep)
    side = Math.max(side, Math.abs((flock.x[i] - group.x) * dy - (flock.y[i] - group.y) * dx))
  return side
}

/** How far the group reaches back along one line through it, so the dog can keep close to the edge and not to a straggler. */
export function backAt(group: Group, flock: Flock, dx: number, dy: number, across: number, width: number): number {
  let back = 0
  for (const i of group.sheep) {
    const x = flock.x[i] - group.x
    const y = flock.y[i] - group.y
    if (Math.abs(x * -dy + y * dx - across) < width)
      back = Math.max(back, x * dx + y * dy)
  }
  return back
}
