import { COUNCIL, PAINT } from '../palette'

/** Nigel, a pigeon: a parking cap and a pass on a lanyard. */
export function Nigel() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.pigeon} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.pigeonWing} />
      <path d="M98 118Q92 150 82 172Q140 196 206 168Q206 144 190 126Z" fill={PAINT.pigeonGreen} />
      <path d="M92 146Q140 170 204 148Q206 160 206 168Q140 196 82 172Z" fill={PAINT.pigeonPurple} />
      <circle cx="138" cy="88" r="42" fill={PAINT.pigeonWing} />
      <path d="M100 87Q83 88 66 101Q83 100 100 105Z" fill={PAINT.slate} />
      <path d="M66 101Q83 99 102 97L100 105Q83 101 66 101Z" fill={PAINT.slateShade} />
      <ellipse cx="99" cy="86" rx="10" ry="7" fill={COUNCIL.white} />
      <circle cx="126" cy="80" r="11" fill={PAINT.pigeonEye} />
      <circle cx="126" cy="80" r="6" fill={COUNCIL.ink} />
      <circle cx="124" cy="78" r="1.9" fill={COUNCIL.white} />
      <path d="M104 146Q130 214 146 196Q176 176 186 142" fill="none" stroke={COUNCIL.stamp} strokeWidth="8" />
      <rect x="122" y="192" width="50" height="36" rx="5" fill={COUNCIL.paper} />
      <path d="M132 204H162M132 214H152" stroke={COUNCIL.stamp} strokeWidth="5" strokeLinecap="round" />
      <path d="M92 56Q138 24 182 56L180 66H96Z" fill={PAINT.uniform} />
      <rect x="82" y="62" width="104" height="9" rx="4" fill={COUNCIL.ink} />
      <rect x="118" y="44" width="30" height="12" rx="3" fill={COUNCIL.mustard} />
    </>
  )
}
