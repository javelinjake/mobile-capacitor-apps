import type { Board, DartsId, Point } from '@ld/treble-top-core'
import type { CSSProperties, ReactNode } from 'react'
import { BOX, DEGREES_A_BED, placed, VIEW_BOX } from '@/components/art/board-paths'
import { BoardFace } from '@/components/art/BoardFace'
import { DartShape } from '@/components/art/Dart'

const SIGHT_LINES = 'M-27 0H-12M27 0H12M0 -27V-12M0 27V12M-19 0a19 19 0 1 0 38 0a19 19 0 1 0 -38 0'

/** Darts in the same turn lean different ways, so three in the same bed can be told apart. */
const leanOf = (place: number) => -18 + place % 3 * 18

function dartInTheBoard(at: Point, place: number): string {
  const { x, y } = placed(at)
  return `translate(${x}px, ${y}px) rotate(${leanOf(place)}deg) scale(0.62)`
}

export interface ShownDart extends Point {
  /** Counts up through the match, so a dart keeps its place as others land. */
  place: number
  /** Thrown just now, rather than being there when the screen opened. */
  isThrown: boolean
}

interface ThrowingBoardProps {
  /** As it is before it turns. The same one for a whole match, so it is only drawn once. */
  board: Board
  /** Places it has been turned. */
  turned?: number
  darts: readonly ShownDart[]
  set: DartsId
  isMarked: boolean
  /** Null while nobody is throwing. */
  aim: Point | null
  isHeld?: boolean
  /** Dim Dot has a hand on the switch. */
  isDark?: boolean
  className?: string
  /** Drawn over the board, in its own box. */
  children?: ReactNode
}

/**
 * The board, the darts in it and the sight. The board turns and the darts stay where they went in, so what a dart scored
 * is what it was in when it landed. It fills whatever room it is given.
 */
export function ThrowingBoard({ board, turned = 0, darts, set, isMarked, aim, isHeld = false, isDark = false, className = '', children }: ThrowingBoardProps) {
  const { middle } = BOX
  const at = aim && placed(aim)
  return (
    <svg viewBox={VIEW_BOX} className={`overflow-visible ${className}`} fill="none" aria-hidden="true">
      <circle cx={middle} cy={middle + 9} r="178" className="fill-panel" />
      <g className="turning" style={{ transform: `rotate(${turned * DEGREES_A_BED}deg)` }}>
        <BoardFace board={board} isMarked={isMarked} />
      </g>
      {children}
      <circle cx={middle} cy={middle} r="178" className="lights fill-lights-out" opacity={isDark ? 0.93 : 0} />
      {darts.map(dart => (
        <g
          key={dart.place}
          className={dart.isThrown ? 'flying' : undefined}
          style={{ '--to': dartInTheBoard(dart, dart.place), 'transform': 'var(--to)' } as CSSProperties}
        >
          <DartShape darts={set} />
        </g>
      ))}
      {at
        ? (
            <g transform={`translate(${at.x} ${at.y})`} strokeLinecap="round">
              <path d={SIGHT_LINES} className="stroke-rim" strokeWidth="7" />
              <path d={SIGHT_LINES} className={isHeld ? 'stroke-gold' : 'stroke-white'} strokeWidth="3.5" />
            </g>
          )
        : null}
    </svg>
  )
}
