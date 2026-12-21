/**
 * Shapes made of grid squares, for packing games: rotate one, move it, and ask whether it fits among the squares
 * already taken. A cell is `[x, y]` with y counting down from the top row.
 */

export type Cell = readonly [number, number]

export interface GridSize {
  width: number
  height: number
}

export const cellKey = ([x, y]: Cell): string => `${x},${y}`

/** The shape moved so its leftmost square is at x 0 and its top square at y 0. */
export function normalise(cells: readonly Cell[]): Cell[] {
  if (cells.length === 0)
    return []
  const minX = Math.min(...cells.map(([x]) => x))
  const minY = Math.min(...cells.map(([, y]) => y))
  return cells.map(([x, y]): Cell => [x - minX, y - minY])
}

/** Width and height of the box around the shape. */
export function bounds(cells: readonly Cell[]): GridSize {
  if (cells.length === 0)
    return { width: 0, height: 0 }
  return { width: Math.max(...cells.map(([x]) => x)) + 1 - Math.min(...cells.map(([x]) => x)), height: Math.max(...cells.map(([, y]) => y)) + 1 - Math.min(...cells.map(([, y]) => y)) }
}

/** The shape turned a quarter clockwise `turns` times (negative turns go the other way), then normalised. */
export function rotate(cells: readonly Cell[], turns = 1): Cell[] {
  let shape = normalise(cells)
  for (let turn = 0; turn < (((turns % 4) + 4) % 4); turn++) {
    const { height } = bounds(shape)
    shape = normalise(shape.map(([x, y]): Cell => [height - 1 - y, x]))
  }
  return shape
}

/** The shape with its top-left corner at `(x, y)`. */
export function placeAt(cells: readonly Cell[], x: number, y: number): Cell[] {
  return normalise(cells).map(([cx, cy]): Cell => [cx + x, cy + y])
}

/** Every square inside the grid and none of them taken. */
export function fits(placed: readonly Cell[], grid: GridSize, taken: ReadonlySet<string>): boolean {
  return placed.every(([x, y]) => x >= 0 && y >= 0 && x < grid.width && y < grid.height && !taken.has(cellKey([x, y])))
}

/** The squares taken by some shapes already placed. */
export function takenBy(shapes: readonly (readonly Cell[])[]): Set<string> {
  return new Set(shapes.flatMap(cells => cells.map(cellKey)))
}

/** Every top-left position where the shape fits, bottom row first then left to right: where gravity would put it. */
export function fitsAt(cells: readonly Cell[], grid: GridSize, taken: ReadonlySet<string>): { x: number, y: number }[] {
  const shape = normalise(cells)
  const size = bounds(shape)
  const out: { x: number, y: number }[] = []
  for (let y = grid.height - size.height; y >= 0; y--) {
    for (let x = 0; x + size.width <= grid.width; x++) {
      if (fits(placeAt(shape, x, y), grid, taken))
        out.push({ x, y })
    }
  }
  return out
}

/** The first place the shape fits, lowest first. Null when it fits nowhere. */
export function firstFit(cells: readonly Cell[], grid: GridSize, taken: ReadonlySet<string>): { x: number, y: number } | null {
  return fitsAt(cells, grid, taken)[0] ?? null
}

/** Whether the squares form one piece, joined edge to edge. */
export function isConnected(cells: readonly Cell[]): boolean {
  if (cells.length === 0)
    return false
  const all = new Set(cells.map(cellKey))
  const seen = new Set([cellKey(cells[0])])
  const queue: Cell[] = [cells[0]]
  while (queue.length > 0) {
    const [x, y] = queue.pop()!
    for (const next of [[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]] as const) {
      const key = cellKey(next)
      if (all.has(key) && !seen.has(key)) {
        seen.add(key)
        queue.push(next)
      }
    }
  }
  return seen.size === all.size
}
