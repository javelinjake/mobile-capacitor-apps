import type { Cell, GridSize } from '@ld/utils/grid/shapes'
import type { KeyboardEvent, PointerEvent, ReactNode } from 'react'
import type { PiecePosition } from './grid-packer'
import { bounds, cellKey, fits, normalise, takenBy } from '@ld/utils/grid/shapes'
import { useRef } from 'react'
import { cellUnder, centreOn, nudgePiece, onBoard, PACKER_CELL, PACKER_PAD, pieceCells, turnMatrix, turnPiece } from './grid-packer'

export interface PackerPiece {
  /** Its shape as it is drawn in `art`, before any turning. */
  shape: readonly Cell[]
  fill: string
  /** Drawn over the squares in a box of `100 × width` by `100 × height` of the unturned shape; it turns with the piece. */
  art?: ReactNode
}

export interface PlacedPiece extends PackerPiece {
  id: string
  position: PiecePosition
}

/** Every colour comes from the app, as CSS values such as `var(--color-base-200)`. */
export interface GridPackerColors {
  /** Empty squares inside the boot. */
  empty: string
  /** Empty squares above the lid. */
  above: string
  line: string
  lid: string
  /** The outline of the piece being packed when it fits, and when it overlaps. */
  ok: string
  bad: string
}

/** The outside edge of a shape, so a piece reads as one thing however many squares it is. */
function outline(cells: readonly Cell[]): string {
  const all = new Set(cells.map(cellKey))
  const c = PACKER_CELL
  return cells.flatMap(([x, y]) => [
    all.has(cellKey([x, y - 1])) ? '' : `M${x * c} ${y * c}h${c}`,
    all.has(cellKey([x + 1, y])) ? '' : `M${(x + 1) * c} ${y * c}v${c}`,
    all.has(cellKey([x, y + 1])) ? '' : `M${x * c} ${(y + 1) * c}h${c}`,
    all.has(cellKey([x - 1, y])) ? '' : `M${x * c} ${y * c}v${c}`,
  ]).join('')
}

function Piece({ piece, position, stroke, strokeWidth, dashed = false, lifted = false }: {
  piece: PackerPiece
  position: PiecePosition
  stroke: string
  strokeWidth: number
  dashed?: boolean
  lifted?: boolean
}) {
  const cells = pieceCells(piece.shape, position)
  const size = bounds(normalise(piece.shape))
  const c = PACKER_CELL
  return (
    <g opacity={lifted ? 0.85 : 1}>
      {cells.map(([x, y]) => <rect key={cellKey([x, y])} x={x * c} y={y * c} width={c} height={c} fill={piece.fill} />)}
      {piece.art
        ? <g transform={`translate(${position.x * c} ${position.y * c}) matrix(${turnMatrix(size.width * c, size.height * c, position.rotation).join(' ')})`}>{piece.art}</g>
        : null}
      <path d={outline(cells)} fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinecap="square" strokeDasharray={dashed ? '18 14' : undefined} />
    </g>
  )
}

/**
 * A packing board: a grid with a lid line, pieces already packed, and one piece to place. Drag the piece to move it
 * (it snaps to the squares), tap it to turn it, or tap an empty part of the board to bring it there. Arrow keys move
 * it and R turns it. The piece can sit over others while you move it; it is drawn dashed in `colors.bad` then. The
 * parent holds the position, so it can send it when time runs out. Presentational otherwise.
 */
export function GridPacker({ grid, lidRow = 0, placed, piece = null, position, onMove, label, colors, disabled = false, className = '' }: {
  grid: GridSize
  /** Rows above this one are above the lid. */
  lidRow?: number
  placed: readonly PlacedPiece[]
  piece?: PackerPiece | null
  position?: PiecePosition
  onMove?: (position: PiecePosition) => void
  label: string
  colors: GridPackerColors
  disabled?: boolean
  className?: string
}) {
  const drag = useRef<{ pointerId: number, from: Cell, start: PiecePosition, onPiece: boolean, moved: boolean } | null>(null)
  const c = PACKER_CELL
  const active = piece && position && !disabled ? { piece, position } : null
  const taken = takenBy(placed.map(item => pieceCells(item.shape, item.position)))
  const fitsNow = active ? fits(pieceCells(active.piece.shape, active.position), grid, taken) : true

  const cellOf = (event: PointerEvent<SVGSVGElement>) =>
    cellUnder({ x: event.clientX, y: event.clientY }, event.currentTarget.getBoundingClientRect(), grid)

  const move = (next: PiecePosition) => {
    if (active && (next.x !== active.position.x || next.y !== active.position.y || next.rotation !== active.position.rotation))
      onMove?.(next)
  }

  const onKeyDown = (event: KeyboardEvent<SVGSVGElement>) => {
    if (!active)
      return
    const step = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key]
    if (step)
      move(nudgePiece(active.piece.shape, active.position, step[0], step[1], grid))
    else if ((event.key === 'r' || event.key === 'R' || event.key === ' ') && !event.metaKey && !event.ctrlKey && !event.altKey)
      move(turnPiece(active.piece.shape, active.position, grid))
    else
      return
    event.preventDefault()
  }

  return (
    <svg
      role={active ? 'application' : 'img'}
      aria-label={active ? `${label}. Drag to move, tap the piece to turn it. Arrow keys move, R turns.` : label}
      aria-roledescription={active ? 'packing board' : undefined}
      tabIndex={active ? 0 : undefined}
      viewBox={`${-PACKER_PAD} ${-PACKER_PAD} ${grid.width * c + 2 * PACKER_PAD} ${grid.height * c + 2 * PACKER_PAD}`}
      className={`ld-box-focus block h-auto w-full touch-none select-none ${active ? 'cursor-grab' : ''} ${className}`}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (!active || drag.current)
          return
        const cell = cellOf(event)
        if (!onBoard(cell, grid))
          return
        const onPiece = pieceCells(active.piece.shape, active.position).some(([x, y]) => x === cell[0] && y === cell[1])
        const start = onPiece ? active.position : centreOn(active.piece.shape, active.position, cell, grid)
        move(start)
        drag.current = { pointerId: event.pointerId, from: cell, start, onPiece, moved: !onPiece }
        event.currentTarget.setPointerCapture?.(event.pointerId)
      }}
      onPointerMove={(event) => {
        const held = drag.current
        if (!active || !held || held.pointerId !== event.pointerId)
          return
        const [x, y] = cellOf(event)
        const dx = x - held.from[0]
        const dy = y - held.from[1]
        if (dx !== 0 || dy !== 0)
          held.moved = true
        move(nudgePiece(active.piece.shape, held.start, dx, dy, grid))
      }}
      onPointerUp={(event) => {
        const held = drag.current
        if (!held || held.pointerId !== event.pointerId)
          return
        drag.current = null
        if (active && held.onPiece && !held.moved)
          move(turnPiece(active.piece.shape, active.position, grid))
      }}
      onPointerCancel={(event) => {
        if (drag.current?.pointerId === event.pointerId)
          drag.current = null
      }}
    >
      {Array.from({ length: grid.height }, (_, y) => Array.from({ length: grid.width }, (_, x) => (
        <rect key={cellKey([x, y])} x={x * c} y={y * c} width={c} height={c} fill={y < lidRow ? colors.above : colors.empty} stroke={colors.line} strokeWidth={3} strokeDasharray={y < lidRow ? '10 10' : undefined} />
      )))}
      {placed.map(item => <Piece key={item.id} piece={item} position={item.position} stroke={colors.line} strokeWidth={8} />)}
      {lidRow > 0 ? <line x1={-6} x2={grid.width * c + 6} y1={lidRow * c} y2={lidRow * c} stroke={colors.lid} strokeWidth={14} strokeLinecap="round" /> : null}
      {active
        ? <Piece piece={active.piece} position={active.position} stroke={fitsNow ? colors.ok : colors.bad} strokeWidth={14} dashed={!fitsNow} lifted />
        : null}
    </svg>
  )
}
