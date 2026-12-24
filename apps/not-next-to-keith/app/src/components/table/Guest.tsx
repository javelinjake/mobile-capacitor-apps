import type { Person } from '@ld/not-next-to-keith-core'
import type { Mood } from '../faces/looks'
import type { Point } from './geometry'
import { nameOf } from '@ld/not-next-to-keith-core'
import { Face } from '../faces/Face'
import { ROOM } from '../faces/palette'
import { NAME_BELOW } from './geometry'

/** A name badge. Its width is worked out from the letters, because a picture cannot measure text. */
function NameBadge({ name }: { name: string }) {
  const width = Math.max(28, name.length * 7.7 + 13)
  return (
    <g transform={`translate(0 ${NAME_BELOW})`}>
      <rect x={-width / 2} y="-9" width={width} height="18" rx="9" fill={ROOM.white} />
      <text y="4.5" textAnchor="middle" fontWeight="700" fontSize="13" fill={ROOM.marquee}>{name}</text>
    </g>
  )
}

export interface GuestProps {
  person: Person
  at: Point
  mood?: Mood
  married?: boolean
  looking?: Point
  named?: boolean
  /** Picked up: a candle-coloured glow behind them. */
  held?: boolean
  /** In a clash: a red ring round them. */
  ringed?: boolean
}

/** Somebody sitting in a chair. Moving `at` slides them there (`keith-guest` in assets/table.css). */
export function Guest({ person, at, mood, married, looking, named = true, held = false, ringed = false }: GuestProps) {
  return (
    <g className="keith-guest" style={{ transform: `translate(${at.x}px, ${at.y}px)` }}>
      {held ? <circle cy="-2" r="33" fill={ROOM.candle} /> : null}
      <g transform="translate(0 1) scale(1.12)">
        <Face person={person} mood={mood} married={married} looking={looking} />
      </g>
      {ringed ? <circle r="33" fill="none" stroke={ROOM.clash} strokeWidth="5" /> : null}
      {named ? <NameBadge name={nameOf(person)} /> : null}
    </g>
  )
}
