import { COUNCIL, PAINT } from '../palette'

/** Dr Anand, an owl: large glasses and a bow tie. */
export function Anand() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.owl} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.oak} />
      <path d="M112 146Q146 132 180 146L188 262H104Z" fill={PAINT.owlChest} />
      <path d="M122 172l8 8 8-8M150 172l8 8 8-8M134 196l8 8 8-8M118 220l8 8 8-8M150 220l8 8 8-8" fill="none" stroke={PAINT.owl} strokeWidth="5" strokeLinecap="round" />
      <path d="M92 34L112 58Q146 40 180 58L200 34Q208 72 196 104Q180 142 146 142Q112 142 96 104Q84 72 92 34Z" fill={PAINT.owl} />
      <circle cx="122" cy="92" r="28" fill={PAINT.cream} />
      <circle cx="170" cy="92" r="28" fill={PAINT.cream} />
      <circle cx="124" cy="92" r="11" fill={COUNCIL.ink} />
      <circle cx="122" cy="90" r="3.5" fill={COUNCIL.white} />
      <circle cx="168" cy="92" r="11" fill={COUNCIL.ink} />
      <circle cx="166" cy="90" r="3.5" fill={COUNCIL.white} />
      <circle cx="122" cy="92" r="28" fill="none" stroke={COUNCIL.ink} strokeWidth="5" />
      <circle cx="170" cy="92" r="28" fill="none" stroke={COUNCIL.ink} strokeWidth="5" />
      <path d="M142 90Q146 84 150 90" fill="none" stroke={COUNCIL.ink} strokeWidth="5" />
      <path d="M138 108L146 128L154 108Q146 102 138 108Z" fill={PAINT.bill} />
      <path d="M146 154L118 142V168ZM146 154L174 142V168Z" fill={COUNCIL.stamp} />
      <circle cx="146" cy="155" r="7" fill={PAINT.crimson} />
    </>
  )
}
