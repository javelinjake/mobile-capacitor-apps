import { COUNCIL, PAINT } from '../palette'

/** Kev, a gull: a striped apron, a paper hat and one red spot on the beak. */
export function Kev() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={COUNCIL.white} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.gullWing} />
      <circle cx="136" cy="88" r="45" fill={COUNCIL.white} />
      <path d="M96 80Q68 81 40 102Q68 101 96 108Z" fill={COUNCIL.mustard} />
      <path d="M40 102Q68 99 98 96L96 108Q68 102 40 102Z" fill={PAINT.gullBeakShade} />
      <circle cx="60" cy="104" r="6" fill={COUNCIL.stamp} />
      <circle cx="122" cy="80" r="11.5" fill={PAINT.paleEye} />
      <circle cx="122" cy="80" r="6.5" fill={COUNCIL.ink} />
      <circle cx="120" cy="78" r="2.1" fill={COUNCIL.white} />
      <path d="M104 62L132 66" stroke={COUNCIL.ink} strokeWidth="7" strokeLinecap="round" />
      <path d="M98 158Q144 184 200 154L214 262H86Z" fill={COUNCIL.white} />
      <path d="M104 160L96 262H112L118 166ZM132 170L130 262H146L146 170ZM162 168L164 262H180L176 164ZM190 158L198 262H214L200 154Z" fill={COUNCIL.stamp} />
      <path d="M96 46Q90 22 112 24Q120 8 142 14Q164 6 172 24Q194 26 184 50Z" fill={COUNCIL.white} stroke={COUNCIL.haze} strokeWidth="4" />
      <rect x="94" y="46" width="92" height="16" rx="4" fill={COUNCIL.haze} />
    </>
  )
}
