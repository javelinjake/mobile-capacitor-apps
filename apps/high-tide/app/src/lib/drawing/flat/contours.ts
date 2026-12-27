/** Heights or depths on a grid, 10 units a square. The value at (column, row) belongs to the middle of that square. */
export interface Field {
  values: ArrayLike<number>
  columns: number
  rows: number
}

export interface Place { x: number, y: number }

/** Squares added round the outside, so a beach carries on off the side of the screen. The top and bottom are repeated. */
export interface Margin {
  sides: number
  above: number
  below: number
  /**
   * What is past the sides on a screen wider than the beach. `mirror`: the same again the other way round, which looks
   * like more sea and sand. `nothing`: one more square and no further, for what somebody dug.
   */
  past: 'mirror' | 'nothing'
}

export const NO_MARGIN: Margin = { sides: 1, above: 1, below: 1, past: 'nothing' }
const SQUARE = 10

/** Which edges of a cell a line goes between, for each way its four corners can be in or out. The high ground is on its right. */
type Edge = 'top' | 'right' | 'bottom' | 'left'
const LINES: readonly (readonly [Edge, Edge])[][] = [
  [],
  [['top', 'left']],
  [['right', 'top']],
  [['right', 'left']],
  [['bottom', 'right']],
  [['top', 'left'], ['bottom', 'right']],
  [['bottom', 'top']],
  [['bottom', 'left']],
  [['left', 'bottom']],
  [['top', 'bottom']],
  [['right', 'top'], ['left', 'bottom']],
  [['right', 'bottom']],
  [['left', 'right']],
  [['top', 'right']],
  [['left', 'top']],
  [],
]
/** The two cases where high corners face each other, when the middle is high as well: the high ground joins up. */
const JOINED: Record<number, readonly (readonly [Edge, Edge])[]> = {
  5: [['top', 'right'], ['bottom', 'left']],
  10: [['left', 'top'], ['right', 'bottom']],
}

/** The column to copy for one that may be off the side, or -1 for none. */
function columnFor(column: number, columns: number, past: Margin['past']): number {
  if (column >= -1 && column <= columns)
    return Math.min(columns - 1, Math.max(0, column))
  if (past === 'nothing')
    return -1
  const there = ((column % (columns * 2)) + columns * 2) % (columns * 2)
  return there < columns ? there : columns * 2 - 1 - there
}

/**
 * The outlines of everywhere above a level, as closed loops: the shapes a map would draw. Each square's corner is one
 * value, and a line is placed between corners by how far each is from the level, so an outline moves smoothly as the
 * water does and not a square at a time.
 */
export function traceContours({ values, columns, rows }: Field, level: number, margin: Margin = NO_MARGIN): Place[][] {
  // One more ring all round, always below the level, closes any shape that runs off the edge.
  const wide = columns + margin.sides * 2 + 2
  const high = rows + margin.above + margin.below + 2
  const heights = new Float32Array(wide * high).fill(-1)
  const sources = Array.from({ length: wide }, (_, column) => columnFor(column - 1 - margin.sides, columns, margin.past))
  for (let row = 1; row < high - 1; row++) {
    const from = Math.min(rows - 1, Math.max(0, row - 1 - margin.above)) * columns
    for (let column = 1; column < wide - 1; column++) {
      const source = sources[column]!
      heights[row * wide + column] = (source < 0 ? 0 : values[from + source]!) - level
    }
  }

  // Every edge a line crosses has a number, and `next` holds where the line that starts there ends.
  const next = new Map<number, number>()
  const across = (row: number, column: number) => (row * wide + column) * 2
  const down = (row: number, column: number) => (row * wide + column) * 2 + 1
  for (let row = 0; row < high - 1; row++) {
    for (let column = 0; column < wide - 1; column++) {
      const corner = row * wide + column
      const a = heights[corner]!
      const b = heights[corner + 1]!
      const c = heights[corner + wide + 1]!
      const d = heights[corner + wide]!
      const shape = (a > 0 ? 1 : 0) + (b > 0 ? 2 : 0) + (c > 0 ? 4 : 0) + (d > 0 ? 8 : 0)
      if (shape === 0 || shape === 15)
        continue
      const lines = a + b + c + d > 0 ? JOINED[shape] ?? LINES[shape]! : LINES[shape]!
      const edges: Record<Edge, number> = { top: across(row, column), right: down(row, column + 1), bottom: across(row + 1, column), left: down(row, column) }
      for (const [start, end] of lines)
        next.set(edges[start], edges[end])
    }
  }

  const placeOf = (edge: number): Place => {
    const corner = edge >> 1
    const other = edge % 2 ? corner + wide : corner + 1
    const one = heights[corner]!
    const two = heights[other]!
    const part = one === two ? 0.5 : one / (one - two)
    const column = corner % wide - 1 - margin.sides
    const row = Math.floor(corner / wide) - 1 - margin.above
    return { x: (column + (edge % 2 ? 0 : part)) * SQUARE + SQUARE / 2, y: (row + (edge % 2 ? part : 0)) * SQUARE + SQUARE / 2 }
  }

  const loops: Place[][] = []
  for (const start of next.keys()) {
    const loop: Place[] = []
    for (let edge: number | undefined = start; edge !== undefined && next.has(edge);) {
      loop.push(placeOf(edge))
      const following: number = next.get(edge)!
      next.delete(edge)
      edge = following
    }
    if (loop.length > 2)
      loops.push(loop)
  }
  return loops
}

/** A line through the middles of the loops' sides, bending at their corners: the corners never show. */
export function smoothPath(loops: readonly (readonly Place[])[]): Path2D {
  const path = new Path2D()
  for (const loop of loops) {
    const last = loop.at(-1)!
    path.moveTo((last.x + loop[0]!.x) / 2, (last.y + loop[0]!.y) / 2)
    loop.forEach((place, index) => {
      const after = loop[(index + 1) % loop.length]!
      path.quadraticCurveTo(place.x, place.y, (place.x + after.x) / 2, (place.y + after.y) / 2)
    })
    path.closePath()
  }
  return path
}
