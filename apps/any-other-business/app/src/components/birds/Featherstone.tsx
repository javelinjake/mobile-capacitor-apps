import { COUNCIL, PAINT } from '../palette'

/** How far each feather leans. */
const TAIL = [-84, -63, -42, -21, 0, 21, 42, 63, 84]

/** Mr Featherstone, a peacock: all of the tail, all of the time. */
export function Featherstone() {
  return (
    <>
      {TAIL.map(angle => (
        <g key={angle} transform={`rotate(${angle} 150 190)`}>
          <path d="M150 190V52" stroke={PAINT.deepTeal} strokeWidth="7" />
          <ellipse cx="150" cy="44" rx="21" ry="30" fill={PAINT.teal} />
          <ellipse cx="150" cy="42" rx="13" ry="18" fill={COUNCIL.mustard} />
          <circle cx="150" cy="44" r="9" fill={PAINT.peacock} />
        </g>
      ))}
      <path d="M112 110C108 170 84 200 86 262H226C236 200 206 170 178 110Z" fill={PAINT.peacock} />
      <circle cx="144" cy="96" r="36" fill={PAINT.peacock} />
      <path d="M146 62L138 34M152 62V28M160 64L168 36" stroke={PAINT.peacock} strokeWidth="5" />
      <circle cx="137" cy="32" r="7" fill={PAINT.teal} />
      <circle cx="152" cy="25" r="7" fill={PAINT.teal} />
      <circle cx="169" cy="33" r="7" fill={PAINT.teal} />
      <path d="M112 94Q97 95 82 106Q97 106 112 110Z" fill={PAINT.peacockBeak} />
      <path d="M82 106Q97 105 114 103L112 110Q97 106 82 106Z" fill={PAINT.peacockBeakShade} />
      <path d="M112 90Q126 76 146 88Q136 100 114 98Z" fill={COUNCIL.white} />
      <circle cx="130" cy="89" r="5" fill={COUNCIL.ink} />
      <circle cx="128" cy="87" r="1.6" fill={COUNCIL.white} />
      <path d="M108 176L146 204L190 172L204 262H92Z" fill={PAINT.waistcoat} />
      <path d="M124 188L146 204L170 186L160 226H134Z" fill={COUNCIL.white} />
      <path d="M134 208h24l-6 14h-12z" fill={COUNCIL.mustard} />
    </>
  )
}
