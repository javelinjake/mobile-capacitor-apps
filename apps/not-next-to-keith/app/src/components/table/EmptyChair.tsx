import type { Person } from '@ld/not-next-to-keith-core'
import type { Point } from './geometry'
import { Face } from '../faces/Face'
import { ROOM } from '../faces/palette'
import { CHAIR_RADIUS } from './geometry'

/** Where up to three pencilled faces go inside one chair, and how big they are. */
const PENCIL_SPOTS: Record<number, { scale: number, spots: readonly Point[] }> = {
  1: { scale: 0.62, spots: [{ x: 0, y: -1 }] },
  2: { scale: 0.42, spots: [{ x: -12, y: 0 }, { x: 12, y: 0 }] },
  3: { scale: 0.38, spots: [{ x: -11.5, y: -8 }, { x: 11.5, y: -8 }, { x: 0, y: 11 }] },
}

const NOBODY: readonly Person[] = []

/** A chair with nobody in it: dashed, or solid when it is being pointed at. */
export function EmptyChair({ at, lit, pencilled = NOBODY }: { at: Point, lit: boolean, pencilled?: readonly Person[] }) {
  const marks = PENCIL_SPOTS[pencilled.length]
  return (
    <g transform={`translate(${at.x} ${at.y})`}>
      <circle
        className={lit ? 'keith-lit' : undefined}
        r={CHAIR_RADIUS}
        fill={ROOM.lightMarquee}
        stroke={ROOM.candle}
        strokeWidth={lit ? 4 : 3}
        strokeDasharray={lit ? undefined : '7 6'}
      />
      {marks
        ? pencilled.map((person, index) => {
            const { x, y } = marks.spots[index]!
            return (
              <g key={person} transform={`translate(${x} ${y}) scale(${marks.scale})`} opacity="0.92">
                <Face person={person} />
              </g>
            )
          })
        : null}
    </g>
  )
}

/** The glow round somebody's chair when it is being pointed at. */
export function TakenChair({ at }: { at: Point }) {
  return <circle className="keith-lit" cx={at.x} cy={at.y} r="33" fill={ROOM.lightMarquee} stroke={ROOM.candle} strokeWidth="4" />
}
