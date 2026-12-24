import { COUNCIL, PAINT } from '../palette'

/** Rev. Dove, a dove: a collar and a small red book. */
export function Dove() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.dove} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.doveWing} />
      <path d="M96 134Q144 164 196 138L230 180L238 262H82L84 196Z" fill={PAINT.cassock} />
      <path d="M118 146Q146 160 176 146L174 168Q146 178 120 168Z" fill={COUNCIL.white} />
      <circle cx="138" cy="92" r="42" fill={PAINT.dove} />
      <path d="M100 91Q86 92 72 102Q86 102 100 105Z" fill={PAINT.doveBeak} />
      <path d="M72 102Q86 100 102 99L100 105Q86 102 72 102Z" fill={PAINT.doveBeakShade} />
      <circle cx="126" cy="84" r="6" fill={COUNCIL.ink} />
      <circle cx="124" cy="82" r="1.9" fill={COUNCIL.white} />
      <path d="M112 70Q122 62 134 66" fill="none" stroke={COUNCIL.ink} strokeWidth="5" strokeLinecap="round" />
      <g transform="translate(206 214)">
        <rect x="-22" y="-28" width="44" height="58" rx="4" fill={COUNCIL.stamp} />
        <path d="M0 -16V16M-11 -6H11" stroke={COUNCIL.mustard} strokeWidth="6" />
      </g>
    </>
  )
}
