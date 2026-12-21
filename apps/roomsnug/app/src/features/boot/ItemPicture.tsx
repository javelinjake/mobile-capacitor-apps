import type { Cell } from '@ld/utils/grid/shapes'
import { INK } from './boot-colours'
import { bootPiece } from './boot-pieces'

/** An item on its own, for a list: drawn over its squares, at any size. */
export function ItemPicture({ id, cells, className = '' }: { id: string, cells: readonly Cell[], className?: string }) {
  const width = Math.max(...cells.map(([x]) => x)) + 1
  const height = Math.max(...cells.map(([, y]) => y)) + 1
  const piece = bootPiece(id, cells)
  return (
    <svg viewBox={`-6 -6 ${width * 100 + 12} ${height * 100 + 12}`} className={`block ${className}`} aria-hidden="true">
      {cells.map(([x, y]) => <rect key={`${x},${y}`} x={x * 100} y={y * 100} width={100} height={100} fill={piece.fill} stroke={INK} strokeWidth={4} />)}
      {piece.art}
    </svg>
  )
}
