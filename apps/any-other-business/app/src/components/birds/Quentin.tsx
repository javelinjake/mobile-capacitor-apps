import { COUNCIL, PAINT } from '../palette'

/** Quentin, a swift: a press card in his hat and a notebook. */
export function Quentin() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={PAINT.swift} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.swiftWing} />
      <circle cx="138" cy="90" r="42" fill={PAINT.swift} />
      <path d="M102 104Q104 132 128 134Q144 124 138 108Z" fill={PAINT.swiftThroat} />
      <path d="M100 89Q88 90 76 101Q88 100 100 103Z" fill={PAINT.swiftBeak} />
      <path d="M76 101Q88 98 102 97L100 103Q88 100 76 101Z" fill={PAINT.soot} />
      <circle cx="126" cy="86" r="6.5" fill={COUNCIL.ink} />
      <circle cx="124" cy="84" r="2.1" fill={COUNCIL.white} />
      <path d="M86 62Q138 46 196 64Q200 74 190 76Q138 60 92 74Q82 72 86 62Z" fill={PAINT.hatBrim} />
      <path d="M104 60Q102 26 126 28Q138 36 152 28Q178 28 178 62Q140 50 104 60Z" fill={PAINT.hat} />
      <path d="M104 58Q140 46 178 60L178 50Q140 38 104 48Z" fill={PAINT.swiftWing} />
      <rect x="150" y="26" width="34" height="24" rx="2" fill={COUNCIL.paper} transform="rotate(12 166 38)" />
      <path d="M158 36l18 4M157 42l12 3" stroke={COUNCIL.stamp} strokeWidth="4" />
      <path d="M98 150Q142 184 196 148L220 262H84Z" fill={PAINT.trenchCoat} />
      <path d="M146 172V262M112 160L128 206L146 178L166 206L184 156" fill="none" stroke={PAINT.coatSeam} strokeWidth="5" />
      <g transform="translate(212 210) rotate(-8)">
        <rect x="-26" y="-34" width="52" height="68" rx="4" fill={COUNCIL.paper} />
        <path d="M-18 -34v-6M-8 -34v-6M2 -34v-6M12 -34v-6" stroke={PAINT.steel} strokeWidth="4" />
        <path d="M-16 -18H16M-16 -6H16M-16 6H8" stroke={COUNCIL.chamber} strokeWidth="4" />
      </g>
    </>
  )
}
