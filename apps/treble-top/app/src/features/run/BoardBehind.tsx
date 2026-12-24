import type { DartsId, Match, Run } from '@ld/treble-top-core'
import { boardFor, dartsInTheBoard } from '@ld/treble-top-core'
import { useMemo } from 'react'
import { ThrowingBoard } from '@/components/throwing/ThrowingBoard'
import { useSettings } from '@/lib/save/game'

/**
 * The board as it was left at the end of a match, with the last darts still in it, in whatever room there is above a
 * card. It goes on under the card, so that there’s no edge to see as the card comes up.
 */
export function BoardBehind({ run, match, set }: { run: Run, match: Match, set: DartsId }) {
  const { markRedBeds } = useSettings()
  const board = useMemo(() => boardFor(run, 0), [run])
  const darts = dartsInTheBoard(match).map(({ x, y }, place) => ({ x, y, place, isThrown: false }))
  return (
    <div className="relative -mb-14 min-h-0 flex-1 overflow-hidden">
      <ThrowingBoard
        board={board}
        turned={boardFor(run, match.hits.length).turned}
        darts={darts}
        set={set}
        isMarked={markRedBeds}
        aim={null}
        className="absolute inset-x-0 bottom-14 w-full translate-y-[8%]"
      />
    </div>
  )
}
