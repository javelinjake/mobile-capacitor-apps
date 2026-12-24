import type { Board } from '@ld/treble-top-core'
import { NUMBERS } from '@ld/treble-top-core'
import { memo } from 'react'
import { bedPaths, BOX, numberPlace, radius } from './board-paths'

const { middle } = BOX
const RIM = 178

/**
 * The board, with whatever the mats have done to it. It only draws again when they change something: the sight and the
 * darts go over it, and a turn is a transform on the outside.
 */
export const BoardFace = memo(({ board, isMarked }: { board: Board, isMarked: boolean }) => {
  const beds = bedPaths(board)
  return (
    <>
      <circle cx={middle} cy={middle} r={RIM} className="fill-rim" />
      {beds.map(bed => (
        <g key={bed.number}>
          <path d={bed.whole} className={bed.isRed ? 'fill-bed-dark' : 'fill-bed-light'} />
          <path d={bed.treble} className={bed.isRed ? 'fill-bed-red' : 'fill-bed-green'} />
          <path d={bed.double} className={bed.isRed ? 'fill-bed-red' : 'fill-bed-green'} />
          {isMarked && bed.isRed ? <path d={bed.lines} className="stroke-white" strokeWidth="2.4" /> : null}
        </g>
      ))}
      {beds.filter(bed => bed.isWide).map(bed => <path key={bed.number} d={bed.treble} className="stroke-gold" strokeWidth="2.5" />)}
      <circle cx={middle} cy={middle} r={radius(board.outer)} className="fill-bed-green" />
      <circle cx={middle} cy={middle} r={radius(board.bull)} className="fill-bed-red" />
      {isMarked ? <path d={`M${middle - radius(board.bull) + 1} ${middle}H${middle + radius(board.bull) - 1}`} className="stroke-white" strokeWidth="2.4" /> : null}
      {NUMBERS.map((number, place) => (
        <text key={number} {...numberPlace(place)} textAnchor="middle" fontSize="17" className="big-words fill-white">{number}</text>
      ))}
    </>
  )
})
BoardFace.displayName = 'BoardFace'
