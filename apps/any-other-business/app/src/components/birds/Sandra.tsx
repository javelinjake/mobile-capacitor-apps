import { COUNCIL, PAINT } from '../palette'

/** Sandra, a magpie: pearls, an earring and a calculator. */
export function Sandra() {
  return (
    <>
      <path d="M96 122C94 170 62 196 74 262H262C272 196 236 156 196 132Z" fill={COUNCIL.white} />
      <path d="M196 132C236 156 272 196 262 262H214C232 208 222 164 180 142Z" fill={PAINT.peacock} />
      <path d="M96 116Q82 154 92 166Q142 186 204 160Q206 140 190 122Z" fill={PAINT.magpie} />
      <circle cx="138" cy="86" r="44" fill={PAINT.magpie} />
      <path d="M98 81Q76 82 54 96Q76 98 98 103Z" fill={PAINT.magpieBeak} />
      <path d="M54 96Q76 96 100 94L98 103Q76 98 54 96Z" fill={PAINT.black} />
      <circle cx="124" cy="80" r="6" fill={COUNCIL.white} />
      <circle cx="122" cy="78" r="1.9" fill={COUNCIL.white} />
      <circle cx="124" cy="80" r="3" fill={COUNCIL.ink} />
      <circle cx="192.9" cy="141.7" r="7" fill={PAINT.pearl} />
      <circle cx="186.1" cy="151.5" r="7" fill={PAINT.pearl} />
      <circle cx="176" cy="159.5" r="7" fill={PAINT.pearl} />
      <circle cx="163.5" cy="165.1" r="7" fill={PAINT.pearl} />
      <circle cx="149.4" cy="167.8" r="7" fill={PAINT.pearl} />
      <circle cx="135" cy="167.4" r="7" fill={PAINT.pearl} />
      <circle cx="121.2" cy="164" r="7" fill={PAINT.pearl} />
      <circle cx="109.2" cy="157.7" r="7" fill={PAINT.pearl} />
      <circle cx="99.9" cy="149.2" r="7" fill={PAINT.pearl} />
      <circle cx="94" cy="139" r="7" fill={PAINT.pearl} />
      <path d="M150 72q14 -10 24 0" fill="none" stroke={COUNCIL.mustard} strokeWidth="5" />
      <circle cx="170" cy="100" r="7" fill={COUNCIL.mustard} />
      <g transform="translate(206 204) rotate(-10)">
        <rect x="-30" y="-34" width="60" height="82" rx="8" fill={COUNCIL.mustard} />
        <rect x="-22" y="-26" width="44" height="18" rx="3" fill={PAINT.screen} />
        <g fill={COUNCIL.ink}>
          <rect x="-22" y="0" width="11" height="10" rx="2" />
          <rect x="-5" y="0" width="11" height="10" rx="2" />
          <rect x="11" y="0" width="11" height="10" rx="2" />
          <rect x="-22" y="16" width="11" height="10" rx="2" />
          <rect x="-5" y="16" width="11" height="10" rx="2" />
          <rect x="11" y="16" width="11" height="26" rx="2" fill={COUNCIL.stamp} />
          <rect x="-22" y="32" width="28" height="10" rx="2" />
        </g>
      </g>
    </>
  )
}
