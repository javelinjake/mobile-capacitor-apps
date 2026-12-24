import { KeithBust } from '@/components/faces/KeithBust'
import { PROPS, ROOM } from '@/components/faces/palette'

/** Keith between two empty chairs, with his name on a card. He is not going anywhere. */
export function KeithStays() {
  return (
    <svg viewBox="0 0 390 288" className="mx-auto block max-h-[34dvh] short:max-h-[24dvh] w-full" role="img" aria-label="Keith, staying put">
      <circle cx="195" cy="318" r="230" fill={ROOM.lightMarquee} />
      {[62, 328].map(x => (
        <circle key={x} cx={x} cy="184" r="27" fill={ROOM.lightMarquee} stroke={ROOM.candle} strokeWidth="3" strokeDasharray="7 6" />
      ))}
      <g transform="translate(195 124) scale(1.24)">
        <KeithBust />
        <path d="M-62 88H62L70 132H-70Z" fill={ROOM.white} />
        <path d="M-70 132H70L64 140H-64Z" fill={PROPS.cardEdge} />
        <text x="0" y="122" textAnchor="middle" className="ld-display" fontSize="33" fill={ROOM.marquee}>Keith</text>
      </g>
    </svg>
  )
}
