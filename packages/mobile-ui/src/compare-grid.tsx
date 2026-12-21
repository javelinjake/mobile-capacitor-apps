import type { ReactNode } from 'react'
import { delayStyle, staggerDelay } from '@ld/ui'
import { useCallback, useEffect, useRef, useState } from 'react'

export type CompareTone = 'primary' | 'neutral' | 'error' | 'muted' | 'base'

export interface CompareCell {
  title: ReactNode
  value?: ReactNode
  tone?: CompareTone
  /** Pinned to the cell's corner, over the cell rather than beside it (reactions, a count), so it never resizes it. */
  badge?: ReactNode
  /** Outlines the cell: the best in its row, say. */
  marked?: boolean
  /** Not shown yet (the person has not played, or the answers are hidden until they do). */
  locked?: boolean
  /** Makes the cell a button. */
  onSelect?: () => void
  /** The button's accessible name, e.g. "Rich's answer to question 2". */
  selectLabel?: string
}

export interface CompareRow {
  id: string
  label: ReactNode
  cells: Record<string, CompareCell>
}

/**
 * The tones, from loudest to quietest: `primary` (the accent fill), `neutral`, `error`, `base` (plain text on a tile)
 * and `muted` (dimmed text). Map a scale onto them in order, so the colour always reads the same way.
 */
const TONES: Record<CompareTone, string> = {
  primary: 'bg-primary text-primary-content',
  neutral: 'bg-neutral text-neutral-content',
  error: 'bg-error text-error-content',
  base: 'bg-base-200 text-base-content',
  muted: 'bg-base-200 text-base-content/55',
}

/** Every column is this wide, whatever is in it, so nothing a cell shows later can move the grid. */
const COLUMN = 'w-[5.75rem] min-w-[5.75rem] max-w-[5.75rem]'
const LABEL_COLUMN = 'w-11 min-w-11 max-w-11'
// Pinned cells paint the page colour over the table's cell spacing beside them, so cells scrolling underneath never
// show through the gaps.
// The sticky offsets are where the columns already sit (the table's 4px spacing, then the label column), so they
// hold still from the first pixel of a scroll instead of sliding over the spacing first.
const PINNED = 'sticky left-[3.25rem] z-[5] bg-base-100 shadow-[0_0_0_4px_var(--color-base-100)]'
const CELL_BOX = 'relative flex min-h-12 w-full flex-col justify-center overflow-hidden px-1.5 py-1 text-left'

/** However big the grid, the last cell starts rising within this many ms. */
const STAGGER_MAX_MS = 480

function Cell({ cell, lockedLabel, index, pinned }: { cell: CompareCell | undefined, lockedLabel: string, index: number, pinned: boolean }) {
  const pin = pinned ? PINNED : ''
  if (!cell)
    return <td className={`p-0 ${pin}`} />
  if (cell.locked) {
    return (
      <td className={`p-0 ${pin}`}>
        <div className="ld-label flex min-h-12 items-center justify-center border-2 border-dashed border-base-300 text-xs text-base-content/70">
          {lockedLabel}
        </div>
      </td>
    )
  }
  const body = (
    <>
      <span className="block truncate whitespace-nowrap text-sm font-semibold leading-tight">{cell.title}</span>
      {cell.value !== undefined && cell.value !== null ? <span className="ld-display ld-tabular block truncate whitespace-nowrap text-lg leading-tight">{cell.value}</span> : null}
      {cell.badge ? <span className="pointer-events-none absolute bottom-0.5 right-0.5 whitespace-nowrap text-sm leading-none">{cell.badge}</span> : null}
    </>
  )
  const className = `${CELL_BOX} ${TONES[cell.tone ?? 'base']} ${cell.marked ? 'shadow-[inset_0_0_0_2px_var(--color-base-content)]' : ''}`
  return (
    <td className={`p-0 ${pin}`}>
      <div className="ld-rise" style={delayStyle(staggerDelay(index, 40, 0, STAGGER_MAX_MS))}>
        {cell.onSelect
          ? <button type="button" data-press className={className} aria-label={cell.selectLabel} onClick={cell.onSelect}>{body}</button>
          : <div className={className}>{body}</div>}
      </div>
    </td>
  )
}

/**
 * Everyone's answers side by side: people across, questions down, one coloured cell each. A real table (so a screen
 * reader announces row and column for each cell) in a box that scrolls sideways with the row labels pinned, so a
 * league of twenty still fits a phone. `pinnedColumn` keeps one column (the player's own) beside the labels too; a
 * fade at the right edge says there is more to scroll.
 *
 * Columns have a fixed width and cell text never wraps, so a badge or a longer value arriving later changes no sizes.
 */
export function CompareGrid({
  caption,
  columns,
  rows,
  totals,
  lockedLabel = 'Locked',
  pinnedColumn,
  rowHeader,
  className = '',
}: {
  caption: string
  columns: Array<{ id: string, label: ReactNode }>
  rows: CompareRow[]
  totals?: { label: ReactNode, cells: Record<string, ReactNode> }
  lockedLabel?: string
  /** A column id to keep in view while the rest scroll. Put it first in `columns`. */
  pinnedColumn?: string
  /** A heading for the column of row labels ("Qs"), in the top-left corner. */
  rowHeader?: ReactNode
  className?: string
}) {
  const box = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  const measure = useCallback(() => {
    const node = box.current
    if (node)
      setMore(node.scrollLeft + node.clientWidth < node.scrollWidth - 4)
  }, [])
  useEffect(() => {
    measure()
    const node = box.current
    if (!node || typeof ResizeObserver === 'undefined')
      return
    const observer = new ResizeObserver(measure)
    observer.observe(node)
    return () => observer.disconnect()
  }, [measure, columns.length])

  const stickyHead = `sticky left-1 z-10 bg-base-100 pr-1 text-left align-middle shadow-[0_0_0_4px_var(--color-base-100)] ${LABEL_COLUMN}`
  const pinned = (id: string) => pinnedColumn === id
  return (
    <div className={`relative ${className}`}>
      {/* Focusable so the sideways scroll works from a keyboard; named by the caption. */}
      <div ref={box} className="ld-no-scrollbar overflow-x-auto" role="region" aria-label={caption} tabIndex={0} onScroll={measure}>
        <table className="border-separate border-spacing-1">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              {rowHeader
                ? <th scope="col" className={`${stickyHead} ld-label text-sm font-semibold text-base-content/70`}>{rowHeader}</th>
                : <td className={stickyHead} />}
              {columns.map(column => (
                <th key={column.id} scope="col" className={`ld-label truncate px-1.5 text-left text-sm font-semibold text-base-content/70 ${COLUMN} ${pinned(column.id) ? PINNED : ''}`}>
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
              <tr key={row.id}>
                <th scope="row" className={`${stickyHead} ld-label text-sm text-base-content/70`}>{row.label}</th>
                {columns.map((column, columnIndex) => (
                  <Cell key={column.id} cell={row.cells[column.id]} lockedLabel={lockedLabel} index={rowIndex * columns.length + columnIndex} pinned={pinned(column.id)} />
                ))}
              </tr>
            ))}
          </tbody>
          {totals
            ? (
                <tfoot>
                  <tr>
                    <th scope="row" className={`${stickyHead} ld-label text-sm`}>{totals.label}</th>
                    {columns.map(column => (
                      <td key={column.id} className={`ld-display ld-tabular truncate whitespace-nowrap border-t-2 border-base-300 px-1.5 pt-1 text-xl ${COLUMN} ${pinned(column.id) ? PINNED : ''}`}>
                        {totals.cells[column.id] ?? null}
                      </td>
                    ))}
                  </tr>
                </tfoot>
              )
            : null}
        </table>
      </div>
      <div aria-hidden="true" className={`pointer-events-none absolute inset-y-0 right-0 w-10 bg-linear-to-l from-base-100 to-transparent transition-opacity duration-200 ${more ? 'opacity-100' : 'opacity-0'}`} />
    </div>
  )
}
