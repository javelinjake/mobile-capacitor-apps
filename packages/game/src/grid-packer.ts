import type { Cell, GridSize } from '@ld/utils/grid/shapes'
import { bounds, placeAt, rotate } from '@ld/utils/grid/shapes'

/** One grid square in board units. Art for a piece is drawn at this scale too: 100 per square. */
export const PACKER_CELL = 100

/** The border round the grid, in board units, so the outer lines are not clipped. */
export const PACKER_PAD = 6

/** Where the piece being packed sits: its top-left square and how many quarter turns clockwise. */
export interface PiecePosition {
  x: number
  y: number
  rotation: number
}

/** The squares a piece covers at a position. */
export function pieceCells(shape: readonly Cell[], position: PiecePosition): Cell[] {
  return placeAt(rotate(shape, position.rotation), position.x, position.y)
}

/** The position moved back inside the grid, so the whole piece is always on the board. */
export function clampPosition(shape: readonly Cell[], position: PiecePosition, grid: GridSize): PiecePosition {
  const size = bounds(rotate(shape, position.rotation))
  const clamp = (value: number, max: number) => Math.min(Math.max(value, 0), Math.max(max, 0))
  return { rotation: ((position.rotation % 4) + 4) % 4, x: clamp(position.x, grid.width - size.width), y: clamp(position.y, grid.height - size.height) }
}

/** The piece turned a quarter clockwise, kept on the board. */
export function turnPiece(shape: readonly Cell[], position: PiecePosition, grid: GridSize): PiecePosition {
  return clampPosition(shape, { ...position, rotation: position.rotation + 1 }, grid)
}

/** The piece moved by whole squares, kept on the board. */
export function nudgePiece(shape: readonly Cell[], position: PiecePosition, dx: number, dy: number, grid: GridSize): PiecePosition {
  return clampPosition(shape, { ...position, x: position.x + dx, y: position.y + dy }, grid)
}

/**
 * The square under a pointer, whatever size the board is drawn at. It can be off the board (a drag that wanders
 * past the edge); `onBoard` says whether it is on it. `box` is the whole drawing, border (`pad`) included.
 */
export function cellUnder(point: { x: number, y: number }, box: { left: number, top: number, width: number, height: number }, grid: GridSize, pad = PACKER_PAD): Cell {
  if (box.width <= 0 || box.height <= 0)
    return [-1, -1]
  const along = (offset: number, drawn: number, squares: number) => {
    const units = squares * PACKER_CELL + 2 * pad
    return Math.floor(((offset / drawn) * units - pad) / PACKER_CELL)
  }
  return [along(point.x - box.left, box.width, grid.width), along(point.y - box.top, box.height, grid.height)]
}

export const onBoard = ([x, y]: Cell, grid: GridSize): boolean => x >= 0 && y >= 0 && x < grid.width && y < grid.height

/** The piece centred on a square, for a tap on an empty part of the board. */
export function centreOn(shape: readonly Cell[], position: PiecePosition, [x, y]: Cell, grid: GridSize): PiecePosition {
  const size = bounds(rotate(shape, position.rotation))
  return clampPosition(shape, { ...position, x: x - Math.floor((size.width - 1) / 2), y: y - Math.floor((size.height - 1) / 2) }, grid)
}

/**
 * The SVG matrix `[a, b, c, d, e, f]` that turns art drawn over the unturned shape (a box `width` by `height`) so it
 * lies over the shape turned `rotation` quarters clockwise. The same mapping as `rotate`.
 */
export function turnMatrix(width: number, height: number, rotation: number): [number, number, number, number, number, number] {
  const matrices: [number, number, number, number, number, number][] = [
    [1, 0, 0, 1, 0, 0],
    [0, 1, -1, 0, height, 0],
    [-1, 0, 0, -1, width, height],
    [0, -1, 1, 0, 0, width],
  ]
  return matrices[((rotation % 4) + 4) % 4]
}
