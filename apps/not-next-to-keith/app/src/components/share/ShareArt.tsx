import type { Ref } from 'react'
import { FacePlaced } from '../faces/Face'
import { KeithBust } from '../faces/KeithBust'
import { ROOM } from '../faces/palette'
import { chairNumbers } from '../table/geometry'

/** The picture is laid out at half size and drawn at 1080 by 1200. */
export const SHARE_SIZE = { width: 540, height: 600 } as const

const MIDDLE = { x: 270, y: 236 } as const
const CHAIR_RING = 128
const MOST_FACES_IN_A_ROW = 8
/** Past this many the row stops growing. The words say how many it really was. */
const MOST_FACES = MOST_FACES_IN_A_ROW * 2

function chairPlace(chair: number, seats: number) {
  const step = 2 * Math.PI / seats
  const angle = -Math.PI / 2 - step / 2 + chair * step
  return { x: MIDDLE.x + Math.cos(angle) * CHAIR_RING, y: MIDDLE.y + Math.sin(angle) * CHAIR_RING }
}

/** Every chair ticked, so it shows a finished table without saying who is in it. */
function TickedChair({ x, y }: { x: number, y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r="28" fill={ROOM.lightMarquee} stroke={ROOM.candle} strokeWidth="3" />
      <path d="M-10 0l7 8 14 -16" fill="none" stroke={ROOM.candle} strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
    </g>
  )
}

/** One Keith for each time he was moved. */
function KeithRow({ moves }: { moves: number }) {
  const faces = Math.min(MOST_FACES, Math.max(1, moves))
  const isTwoRows = faces > MOST_FACES_IN_A_ROW
  const inARow = isTwoRows ? Math.ceil(faces / 2) : faces
  const scale = isTwoRows ? 0.62 : 1
  return Array.from({ length: faces }, (_, index) => {
    const row = Math.floor(index / inARow)
    const inThisRow = row === 0 ? inARow : faces - inARow
    const x = SHARE_SIZE.width / 2 + (index % inARow - (inThisRow - 1) / 2) * 60 * scale
    const y = 516 + (isTwoRows ? row * 34 - 16 : 0)
    return <FacePlaced key={index} person="keith" x={x} y={y} scale={scale} />
  })
}

/** The share picture without its words. The words are drawn on afterwards, in the game's own typefaces. */
export function ShareArt({ ref, seats, keithMoves }: { ref: Ref<SVGSVGElement>, seats: number, keithMoves: number }) {
  return (
    <svg
      ref={ref}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${SHARE_SIZE.width} ${SHARE_SIZE.height}`}
      width={SHARE_SIZE.width * 2}
      height={SHARE_SIZE.height * 2}
      aria-hidden="true"
    >
      <rect width={SHARE_SIZE.width} height={SHARE_SIZE.height} fill={ROOM.marquee} />
      <circle cx={MIDDLE.x} cy={MIDDLE.y + 8} r="90" fill={ROOM.shadow} />
      <circle cx={MIDDLE.x} cy={MIDDLE.y} r="90" fill={ROOM.tablecloth} />
      <circle cx={MIDDLE.x} cy={MIDDLE.y} r="80" fill="none" stroke={ROOM.blush} strokeWidth="3" />
      {chairNumbers(seats).map((chair) => {
        const { x, y } = chairPlace(chair, seats)
        return <TickedChair key={chair} x={x} y={y} />
      })}
      <g transform={`translate(${MIDDLE.x} ${MIDDLE.y - 7}) scale(0.88)`}><KeithBust /></g>
      <KeithRow moves={keithMoves} />
    </svg>
  )
}
