import { ROOM } from '../faces/palette'
import { chairAt, zigzagBetween } from './geometry'

/** The red zigzag between two neighbours who should not be. */
export function Zigzag({ chairs: [one, other], seats }: { chairs: readonly [number, number], seats: number }) {
  const path = zigzagBetween(chairAt(one, seats), chairAt(other, seats))
  return (
    <g className="keith-zigzag" fill="none" strokeLinejoin="round" strokeLinecap="round">
      <path d={path} pathLength="1" stroke={ROOM.white} strokeWidth="10" />
      <path d={path} pathLength="1" stroke={ROOM.clash} strokeWidth="5" />
    </g>
  )
}
