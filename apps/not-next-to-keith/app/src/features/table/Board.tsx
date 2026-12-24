import type { Wedding } from '@ld/not-next-to-keith-core'
import type { RefObject } from 'react'
import type { Dragging, useDrag } from './use-drag'
import type { Table } from './use-table'
import { clashes, coupleNames, describeChair, isCouple, unhappyPeople } from '@ld/not-next-to-keith-core'
import { BOARD, chairAt, chairNumbers } from '@/components/table/geometry'
import { TablePicture } from '@/components/table/TablePicture'
import { useSettings } from '@/lib/save/game'

/** A chair's button, on a table 390 wide. */
const CHAIR_BUTTON = 60

const percent = (part: number, whole: number) => `${part / whole * 100}%`

interface BoardProps {
  ref: RefObject<HTMLDivElement | null>
  wedding: Wedding
  table: Table
  dragging: Dragging | null
  pressable: ReturnType<typeof useDrag>['pressable']
  /** Chairs Nan is pointing at. */
  lit: readonly number[]
  onPencil: (chair: number) => void
  onCouple: () => void
}

/**
 * The table, with a real button over every chair. The picture underneath is only a picture: the buttons are what is
 * tapped, dragged from, reached by a keyboard and read out.
 */
export function Board({ ref, wedding, table, dragging, pressable, lit, onPencil, onCouple }: BoardProps) {
  const settings = useSettings()
  const { playing, held } = table.state
  const { seating, pencil } = playing
  const pointedAt = dragging?.over === null || dragging === null ? lit : [dragging.over]

  function tap(chair: number) {
    const sitting = table.whoIsIn(chair)
    if (sitting !== undefined && isCouple(wedding, sitting))
      onCouple()
    else if (sitting === undefined && held === null)
      onPencil(chair)
    else
      table.tapChair(chair)
  }

  return (
    <div
      ref={ref}
      role="group"
      aria-label={`${coupleNames(wedding.couple)}’s table, ${wedding.seats} chairs`}
      className="relative mx-auto shrink-0"
      style={{ width: 'min(100%, 28rem, calc((var(--ld-visible-height, 100dvh) - var(--safe-top) - var(--safe-bottom)) * 0.5))', aspectRatio: `${BOARD.width} / ${BOARD.height}` }}
    >
      <TablePicture
        wedding={wedding}
        seating={seating}
        pencil={pencil}
        lit={pointedAt}
        held={held}
        dragged={dragging?.person}
        clashes={table.showsClashes ? clashes(wedding, seating) : []}
        unhappy={table.showsClashes ? unhappyPeople(wedding, seating) : []}
        names={settings.names}
        finished={table.isFinished}
        lookAtKeith={table.isFinished}
      />
      {chairNumbers(wedding.seats).map((chair) => {
        const sitting = table.whoIsIn(chair)
        const { x, y } = chairAt(chair, wedding.seats)
        const canMove = sitting !== undefined && !isCouple(wedding, sitting)
        return (
          <button
            key={chair}
            type="button"
            data-chair={chair}
            disabled={table.isFinished}
            aria-label={describeChair(wedding, playing, chair)}
            aria-pressed={sitting !== undefined && held === sitting}
            className="absolute aspect-square -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{
              left: percent(x, BOARD.width),
              top: percent(y, BOARD.height),
              width: percent(CHAIR_BUTTON, BOARD.width),
              // A finger on a guest is a drag, not a scroll.
              touchAction: 'none',
            }}
            {...pressable(canMove ? sitting : null, () => tap(chair), sitting === undefined ? () => onPencil(chair) : undefined)}
          />
        )
      })}
    </div>
  )
}
