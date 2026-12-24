import { COUNCIL, PAINT } from '../palette'

/** Mr Rook, a rook: a monocle, a tie and a quill. */
export function Rook() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.rook} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.rookWing} />
      <path d="M112 160L146 190L182 156L176 262H118Z" fill={COUNCIL.white} />
      <path d="M146 186L134 200L142 262H156L160 200Z" fill={COUNCIL.chamber} />
      <circle cx="138" cy="88" r="44" fill={PAINT.rook} />
      <path d="M100 82Q70 84 40 108Q70 106 100 114Z" fill={PAINT.rookBeak} />
      <path d="M40 108Q70 104 102 100L100 114Q70 107 40 108Z" fill={PAINT.steel} />
      <circle cx="124" cy="82" r="6" fill={COUNCIL.white} />
      <circle cx="122" cy="80" r="1.9" fill={COUNCIL.white} />
      <circle cx="123" cy="82" r="3" fill={COUNCIL.ink} />
      <circle cx="124" cy="82" r="17" fill="none" stroke={COUNCIL.mustard} strokeWidth="4.5" />
      <path d="M141 80L178 74" stroke={COUNCIL.mustard} strokeWidth="4.5" />
      <path d="M206 236Q212 160 250 118Q262 160 218 228Z" fill={COUNCIL.paper} stroke={COUNCIL.haze} strokeWidth="3" />
      <path d="M208 244Q220 180 246 130" fill="none" stroke={PAINT.steel} strokeWidth="4" />
    </>
  )
}
