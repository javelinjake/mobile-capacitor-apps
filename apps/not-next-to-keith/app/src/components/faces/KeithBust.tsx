import { FACE, KEITH, ROOM } from './palette'

/** Keith from the waist up, in his good suit. About 132 across and centred on 0, 0. Put it inside an `<svg>`. */
export function KeithBust() {
  return (
    <g>
      <path d="M-66 108Q-64 58 -24 50H24Q64 58 66 108Z" fill={KEITH.suit} />
      <path d="M-20 48L0 80L20 48L12 108H-12Z" fill={ROOM.white} />
      <path d="M0 72L-9 82L-5 108H5L9 82Z" fill={ROOM.coral} />
      <g transform="translate(40 76)">
        <circle r="8" fill={ROOM.white} />
        <circle cx="-6" cy="-4" r="6" fill={ROOM.blush} />
        <circle cx="6" cy="-4" r="6" fill={ROOM.blush} />
        <circle cy="6" r="6" fill={ROOM.blush} />
        <circle r="4" fill={ROOM.coral} />
      </g>
      <ellipse cx="-46" cy="2" rx="12" ry="16" fill={KEITH.ear} />
      <ellipse cx="46" cy="2" rx="12" ry="16" fill={KEITH.ear} />
      <path d="M-46 -4q-6 6 0 12M46 -4q6 6 0 12" fill="none" stroke={KEITH.earFold} strokeWidth="3" strokeLinecap="round" />
      <path d="M-45 -8Q-46 -52 0 -54Q46 -52 45 -8Q48 56 0 58Q-48 56 -45 -8Z" fill={KEITH.skin} />
      <path d="M-46 -12Q-58 -30 -44 -34Q-36 -22 -40 -6ZM46 -12Q58 -30 44 -34Q36 -22 40 -6Z" fill={KEITH.hair} />
      <path d="M-14 -44Q4 -50 18 -40" fill="none" stroke={KEITH.shine} strokeWidth="7" strokeLinecap="round" />
      <path d="M-34 -18Q-20 -24 -6 -8M34 -18Q20 -24 6 -8" fill="none" stroke={KEITH.brow} strokeWidth="9" strokeLinecap="round" />
      <circle cx="-17" cy="4" r="6" fill={FACE.line} />
      <circle cx="17" cy="4" r="6" fill={FACE.line} />
      <path d="M-28 -2Q-17 -8 -7 1M28 -2Q17 -8 7 1" fill="none" stroke={KEITH.eyelid} strokeWidth="3.5" strokeLinecap="round" />
      <ellipse cy="16" rx="12" ry="10" fill={KEITH.nose} />
      <path d="M-32 34Q-20 16 0 24Q20 16 32 34Q18 38 0 33Q-18 38 -32 34Z" fill={KEITH.hair} />
      <path d="M-13 47Q0 38 13 47" fill="none" stroke={FACE.line} strokeWidth="4.5" strokeLinecap="round" />
    </g>
  )
}
