import { COUNCIL, PAINT, PROPS } from '../palette'

/** Any duck at all. */
export function Duck() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={COUNCIL.white} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.duckWing} />
      <circle cx="136" cy="92" r="46" fill={COUNCIL.white} />
      <path d="M96 90Q56 82 48 102Q58 120 102 114Q92 102 96 90Z" fill={PAINT.bill} />
      <path d="M48 102Q74 108 98 105L102 114Q58 120 48 102Z" fill={PAINT.billShade} />
      <circle cx="124" cy="84" r="6.5" fill={COUNCIL.ink} />
      <circle cx="122" cy="82" r="2.1" fill={COUNCIL.white} />
      <path d="M108 66L136 74" stroke={COUNCIL.ink} strokeWidth="7" strokeLinecap="round" />
    </>
  )
}

/** A duck voting. It goes behind the duck. */
export function RaisedWing() {
  return <path d="M206 150Q236 90 224 26Q196 60 176 142Z" fill={COUNCIL.white} stroke={PROPS.wingLine} strokeWidth="5" strokeLinejoin="round" />
}
