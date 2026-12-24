import { COUNCIL, PAINT } from '../palette'
import { Duck } from './Duck'

/** Gerald, a duck: a flat cap and a clipboard. */
export function Gerald() {
  return (
    <>
      <Duck />
      <path d="M96 38Q136 20 178 42L186 58H92Z" fill={PAINT.cap} />
      <path d="M84 58Q136 46 196 58Q198 66 190 66H90Q82 66 84 58Z" fill={PAINT.capShade} />
      <g transform="translate(206 196) rotate(-12)">
        <rect x="-36" y="-26" width="72" height="94" rx="5" fill={PAINT.clipboard} />
        <rect x="-30" y="-16" width="60" height="78" fill={COUNCIL.paper} />
        <rect x="-14" y="-34" width="28" height="14" rx="4" fill={PAINT.steel} />
        <path d="M-20 0H20M-20 12H20M-20 24H8M-20 36H16" stroke={COUNCIL.chamber} strokeWidth="4" />
      </g>
    </>
  )
}
