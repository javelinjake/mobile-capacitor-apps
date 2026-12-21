import type { Cell } from '@ld/utils/grid/shapes'
import { cellKey } from '@ld/utils/grid/shapes'
import { describe, expect, it } from 'vitest'
import { cellUnder, centreOn, clampPosition, nudgePiece, onBoard, pieceCells, turnMatrix, turnPiece } from '../src/grid-packer'

const L: Cell[] = [[0, 0], [0, 1], [0, 2], [1, 2]]
const grid = { width: 5, height: 6 }
const keys = (cells: readonly Cell[]) => cells.map(cellKey).sort()

describe('grid packer', () => {
  it('keeps the whole piece on the board when it moves or turns', () => {
    expect(clampPosition(L, { x: 9, y: -3, rotation: 0 }, grid)).toEqual({ x: 3, y: 0, rotation: 0 })
    expect(nudgePiece(L, { x: 0, y: 0, rotation: 0 }, -1, 0, grid)).toEqual({ x: 0, y: 0, rotation: 0 })
    // Lying flat it is three wide, so at x 3 a turn pulls it back to x 2.
    expect(turnPiece(L, { x: 3, y: 0, rotation: 0 }, grid)).toEqual({ x: 2, y: 0, rotation: 1 })
    expect(turnPiece(L, { x: 0, y: 0, rotation: 3 }, grid).rotation).toBe(0)
  })

  it('finds the square under a pointer at any drawn size, and says when it is off the board', () => {
    const box = { left: 10, top: 20, width: 250, height: 300 }
    expect(cellUnder({ x: 10, y: 20 }, box, grid, 0)).toEqual([0, 0])
    expect(cellUnder({ x: 259, y: 319 }, box, grid, 0)).toEqual([4, 5])
    const off = cellUnder({ x: 300, y: 0 }, box, grid, 0)
    expect(onBoard(off, grid)).toBe(false)
    expect(onBoard(cellUnder({ x: 0, y: 0 }, { left: 0, top: 0, width: 0, height: 0 }, grid), grid)).toBe(false)
  })

  it('leaves the border round the grid out when it finds a square', () => {
    // Drawn 512 wide: 500 units of grid and 6 of border each side, one unit to a pixel.
    const box = { left: 0, top: 0, width: 512, height: 612 }
    expect(cellUnder({ x: 103, y: 50 }, box, grid)).toEqual([0, 0])
    expect(cellUnder({ x: 107, y: 50 }, box, grid)).toEqual([1, 0])
    expect(cellUnder({ x: 405, y: 605 }, box, grid)).toEqual([3, 5])
    expect(onBoard(cellUnder({ x: 3, y: 50 }, box, grid), grid)).toBe(false)
  })

  it('brings the piece to a tapped square, centred and on the board', () => {
    expect(pieceCells(L, centreOn(L, { x: 0, y: 0, rotation: 0 }, [2, 3], grid))).toContainEqual([2, 3])
    expect(centreOn(L, { x: 0, y: 0, rotation: 0 }, [4, 5], grid)).toEqual({ x: 3, y: 3, rotation: 0 })
  })

  it('turns the art with the piece: the middle of each square lands on a square of the turned shape', () => {
    for (const rotation of [0, 1, 2, 3]) {
      const [a, b, c, d, e, f] = turnMatrix(2, 3, rotation)
      const moved = L.map(([x, y]): Cell => {
        const [px, py] = [x + 0.5, y + 0.5]
        return [Math.floor(a * px + c * py + e), Math.floor(b * px + d * py + f)]
      })
      expect(keys(moved)).toEqual(keys(pieceCells(L, { x: 0, y: 0, rotation })))
    }
  })
})
