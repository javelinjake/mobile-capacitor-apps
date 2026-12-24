import { COUNCIL, PAINT } from '../palette'

/** Dot, a wren: a spotted headscarf and a very firm brooch. */
export function Dot() {
  return (
    <>
      <path d="M214 168L262 84L282 92L240 190Z" fill={PAINT.oak} />
      <path d="M240 122l26 12M232 140l26 12" stroke={PAINT.bark} strokeWidth="5" />
      <path d="M96 150C80 190 84 230 92 262H236C252 220 240 176 200 156Z" fill={PAINT.wren} />
      <path d="M112 178Q100 220 112 262H176Q190 210 168 176Z" fill={PAINT.wrenChest} />
      <circle cx="144" cy="120" r="42" fill={PAINT.wren} />
      <path d="M104 106Q128 92 160 104" fill="none" stroke={PAINT.cream} strokeWidth="8" strokeLinecap="round" />
      <path d="M104 119Q89 120 74 130Q89 130 104 133Z" fill={PAINT.bark} />
      <path d="M74 130Q89 128 106 127L104 133Q89 130 74 130Z" fill={PAINT.robinBeak} />
      <circle cx="130" cy="120" r="6.5" fill={COUNCIL.ink} />
      <circle cx="128" cy="118" r="2.1" fill={COUNCIL.white} />
      <path d="M100 104Q112 66 152 70Q192 76 188 122L176 150Q178 108 150 98Q124 90 100 104Z" fill={PAINT.headscarf} />
      <circle cx="130" cy="82" r="4" fill={COUNCIL.white} />
      <circle cx="152" cy="86" r="4" fill={COUNCIL.white} />
      <circle cx="170" cy="100" r="4" fill={COUNCIL.white} />
      <circle cx="178" cy="122" r="4" fill={COUNCIL.white} />
      <circle cx="192" cy="196" r="17" fill={PAINT.badge} />
      <circle cx="192" cy="196" r="10" fill={COUNCIL.mustard} />
    </>
  )
}
