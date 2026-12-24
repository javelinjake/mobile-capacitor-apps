import type { Field, Flock } from '../flock/types'
import type { Group } from './groups'
import { wayAt } from '../flock/crossings'
import { GROUND } from '../flock/numbers'

/** The size of the squares the robot plans its way across. */
const SQUARE = 26
/** What it costs to run through a square with sheep in it or next to it, against 1 for an empty one. */
const AMONG = 14
const BESIDE = 5
const NEARBY = 1.5

interface Place { x: number, y: number }

/** Squares waiting to be looked at, the cheapest first. */
class Waiting {
  private readonly squares: number[] = []
  private readonly costs: number[] = []

  get isEmpty() {
    return this.squares.length === 0
  }

  add(square: number, cost: number) {
    let at = this.squares.length
    while (at > 0) {
      const above = (at - 1) >> 1
      if (this.costs[above] <= cost)
        break
      this.squares[at] = this.squares[above]
      this.costs[at] = this.costs[above]
      at = above
    }
    this.squares[at] = square
    this.costs[at] = cost
  }

  take(): { square: number, cost: number } {
    const taken = { square: this.squares[0], cost: this.costs[0] }
    const square = this.squares.pop()!
    const cost = this.costs.pop()!
    const { length } = this.squares
    let at = 0
    for (let below = 1; below < length; below = at * 2 + 1) {
      if (below + 1 < length && this.costs[below + 1] < this.costs[below])
        below++
      if (this.costs[below] >= cost)
        break
      this.squares[at] = this.squares[below]
      this.costs[at] = this.costs[below]
      at = below
    }
    if (length > 0) {
      this.squares[at] = square
      this.costs[at] = cost
    }
    return taken
  }
}

/** What each square costs to run through: more near the sheep it is trying not to disturb, and nothing gets through a bush. */
function costsOf(flock: Flock, field: Field, group: Group, columns: number, rows: number): Float64Array {
  const costs = new Float64Array(columns * rows).fill(1)
  const raise = (column: number, row: number, to: number) => {
    if (column >= 0 && row >= 0 && column < columns && row < rows)
      costs[row * columns + column] = Math.max(costs[row * columns + column], to)
  }
  for (const i of group.sheep) {
    const column = Math.floor(flock.x[i] / SQUARE)
    const row = Math.floor(flock.y[i] / SQUARE)
    for (let r = -3; r <= 3; r++) {
      for (let c = -3; c <= 3; c++) {
        const away = Math.max(Math.abs(r), Math.abs(c))
        raise(column + c, row + r, away === 0 ? AMONG : away === 1 ? BESIDE : NEARBY)
      }
    }
  }
  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) * SQUARE
    for (let column = 0; column < columns; column++) {
      const x = (column + 0.5) * SQUARE
      const isInBush = field.bushes.some(bush => Math.hypot(x - bush.x, y - bush.y) < bush.r + GROUND.dogBush)
      const isInStream = field.crossings.some(crossing => Math.abs(y - crossing.y) < crossing.half && !wayAt(crossing, x))
      if (isInBush || isInStream || y < field.wallY)
        costs[row * columns + column] = Infinity
    }
  }
  return costs
}

/** Whether a wall or a stream is in the way between two places one above the other. */
function isShut(field: Field, x: number, y: number, toY: number): boolean {
  return field.crossings.some(crossing => (y > crossing.y) !== (toY > crossing.y) && !wayAt(crossing, x))
}

/** Where to run next to get from one place to another without going through the sheep, a wall, a stream or a bush. */
export function findWay(flock: Flock, field: Field, group: Group, from: Place, to: Place): Place {
  const columns = Math.ceil(field.width / SQUARE)
  const rows = Math.ceil(field.height / SQUARE)
  const squareAt = (place: Place) => Math.min(rows - 1, Math.max(0, Math.floor(place.y / SQUARE))) * columns
    + Math.min(columns - 1, Math.max(0, Math.floor(place.x / SQUARE)))
  const start = squareAt(from)
  const end = squareAt(to)
  if (start === end)
    return to

  const costs = costsOf(flock, field, group, columns, rows)
  costs[start] = costs[end] = 1
  // Worked backwards from the end, so the first step is the one that is needed.
  const best = new Float64Array(columns * rows).fill(Infinity)
  const next = new Int32Array(columns * rows).fill(-1)
  const waiting = new Waiting()
  best[end] = 0
  waiting.add(end, 0)
  while (!waiting.isEmpty) {
    const { square, cost } = waiting.take()
    if (square === start)
      break
    if (cost > best[square])
      continue
    const column = square % columns
    const row = Math.floor(square / columns)
    for (let r = -1; r <= 1; r++) {
      for (let c = -1; c <= 1; c++) {
        const isInField = column + c >= 0 && column + c < columns && row + r >= 0 && row + r < rows
        if ((r === 0 && c === 0) || !isInField)
          continue
        const y = (row + 0.5) * SQUARE
        if (r !== 0 && (isShut(field, (column + 0.5) * SQUARE, y, y + r * SQUARE) || isShut(field, (column + c + 0.5) * SQUARE, y, y + r * SQUARE)))
          continue
        const beside = square + r * columns + c
        const total = cost + costs[beside] * (r !== 0 && c !== 0 ? 1.414 : 1)
        if (total < best[beside]) {
          best[beside] = total
          next[beside] = square
          waiting.add(beside, total)
        }
      }
    }
  }

  // Two squares ahead, so it runs in curves and not in steps.
  let ahead = start
  for (let i = 0; i < 2 && next[ahead] >= 0; i++)
    ahead = next[ahead]
  if (ahead === end || ahead === start)
    return to
  return { x: (ahead % columns + 0.5) * SQUARE, y: (Math.floor(ahead / columns) + 0.5) * SQUARE }
}
