import type { Sign } from '@ld/little-fixing-core'
import { isAhead, isOnTheWay, SEATS, WHEEL } from './wheel'

/**
 * The wheel you made, held up against the night. Only a picture: the buttons turn it, and what it has stopped on is said in
 * words as well, so nobody needs to see it.
 */
export function Wheel({ followed }: { followed: readonly Sign[] }) {
  return (
    <svg viewBox={`0 0 ${WHEEL.wide} ${WHEEL.tall}`} className="lf-wheel" aria-hidden="true">
      {SEATS.map((seat) => {
        const isHere = seat.signs.length === followed.length && isOnTheWay(seat, followed)
        const look = isHere ? 'here' : isOnTheWay(seat, followed) ? 'way' : isAhead(seat, followed) ? 'ahead' : 'off'
        return (
          <g key={seat.signs.join('')} data-look={look}>
            <path d={seat.path} />
            <text x={seat.x} y={seat.y} textAnchor="middle" dominantBaseline="central">{seat.letter}</text>
          </g>
        )
      })}
      <circle cx={WHEEL.middle} cy={WHEEL.foot} r={20} />
    </svg>
  )
}
