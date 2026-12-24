import { COUNCIL, PAINT } from '../palette'

/** Clive, a cockerel, mid-sentence. */
export function Clive() {
  return (
    <>
      <path d="M206 160Q262 96 250 52Q286 104 264 200Z" fill={PAINT.deepTeal} />
      <path d="M200 166Q244 120 236 84Q262 124 246 204Z" fill={PAINT.teal} />
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.hackles} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.henWing} />
      <path d="M96 120Q80 160 92 188l16-14 12 18 16-16 14 18 16-18 14 14 14-20Q208 146 192 124Z" fill={COUNCIL.mustard} />
      <path d="M108 56Q92 14 118 24Q120 0 140 16Q156 -4 164 20Q190 14 178 60Z" fill={PAINT.comb} />
      <circle cx="142" cy="84" r="42" fill={PAINT.hackles} />
      <path d="M106 76Q76 66 52 82Q78 90 104 92ZM106 106Q84 100 66 116Q86 122 108 116Z" fill={COUNCIL.mustard} />
      <path d="M104 90Q84 92 72 104Q88 104 106 108Z" fill={PAINT.crimson} />
      <path d="M108 118Q94 146 110 154Q126 150 124 122Z" fill={PAINT.comb} />
      <circle cx="130" cy="72" r="6" fill={COUNCIL.ink} />
      <circle cx="128" cy="70" r="1.9" fill={COUNCIL.white} />
      <path d="M114 56L142 64" stroke={COUNCIL.ink} strokeWidth="7" strokeLinecap="round" />
    </>
  )
}
