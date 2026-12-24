import { COUNCIL, PROPS } from '../palette'

function Wheel({ x, r = 17 }: { x: number, r?: number }) {
  return (
    <>
      <circle cx={x} cy={-r} r={r} fill={PROPS.iron} />
      <circle cx={x} cy={-r} r={r * 0.42} fill={PROPS.stone} />
    </>
  )
}

/** Not anybody’s car. */
export function Car({ hasTicket = false, paint = COUNCIL.white }: { hasTicket?: boolean, paint?: string }) {
  return (
    <g>
      <path d="M-92 -31Q-92 -53 -66 -55L-40 -77H32L60 -53Q92 -51 92 -27V-17H-92Z" fill={paint} stroke={PROPS.iron} strokeWidth="5" strokeLinejoin="round" />
      <path d="M-32 -71L-50 -53H-6V-71ZM2 -71V-53H48L28 -71Z" fill={PROPS.stoneShade} />
      <circle cx="-84" cy="-38" r="5" fill={COUNCIL.mustard} />
      <Wheel x={-50} />
      <Wheel x={52} />
      {hasTicket ? <rect x="4" y="-73" width="26" height="20" fill={COUNCIL.paper} stroke={PROPS.iron} strokeWidth="3" /> : null}
    </g>
  )
}

/** Two yellow jaws and a padlock, for whatever Nigel has caught. */
export function Clamp() {
  return (
    <g>
      <path d="M-24 -30A24 24 0 0 1 24 -30" fill="none" stroke={COUNCIL.mustard} strokeWidth="11" strokeLinecap="round" />
      <path d="M0 -52V-6" stroke={COUNCIL.mustard} strokeWidth="11" strokeLinecap="round" />
      <rect x="-12" y="-28" width="24" height="20" rx="4" fill={COUNCIL.stamp} />
      <circle cx="0" cy="-18" r="4" fill={COUNCIL.white} />
    </g>
  )
}

const AWNING = [-70, -46, -22, 2, 26, 50]

/** Kev’s van, open. */
export function ChipVan() {
  return (
    <g>
      <path d="M-96 -14V-104Q-96 -116 -84 -116H70Q84 -116 90 -100L102 -62V-14Z" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="5" strokeLinejoin="round" />
      <path d="M-96 -34H102V-14H-96Z" fill={COUNCIL.stamp} />
      <rect x="-72" y="-84" width="138" height="42" fill={PROPS.night} />
      {AWNING.map((x, index) => <path key={x} d={`M${x - 4} -90H${x + 20}V-72Q${x + 8} -60 ${x - 4} -72Z`} fill={index % 2 ? COUNCIL.white : COUNCIL.stamp} />)}
      <path d="M-78 -42H72V-34H-78Z" fill={PROPS.stoneShade} />
      <Wheel x={-58} />
      <Wheel x={62} />
      <g transform="translate(-6 -116)">
        <path d="M-18 -44L-12 -20M-6 -52L-4 -20M6 -50L4 -20M18 -42L12 -20" stroke={COUNCIL.mustard} strokeWidth="9" strokeLinecap="round" />
        <path d="M-24 -28H24L16 0H-16Z" fill={COUNCIL.stamp} />
      </g>
    </g>
  )
}

/** Sent by the county. It doesn’t do chips. */
export function CountyVan() {
  return (
    <g>
      <path d="M-96 -14V-104Q-96 -112 -88 -112H44V-88H70Q80 -88 84 -78L98 -48V-14Z" fill={PROPS.night} stroke={PROPS.iron} strokeWidth="5" strokeLinejoin="round" />
      <path d="M52 -80H70Q75 -80 77 -74L87 -50H52Z" fill={PROPS.glass} />
      <circle cx="-26" cy="-64" r="24" fill={COUNCIL.mustard} />
      <path d="M-18 -72Q-20 -79 -27 -78Q-34 -75 -31 -67L-30 -60Q-30 -54 -34 -51H-17M-35 -62H-22" fill="none" stroke={PROPS.night} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" />
      <Wheel x={-56} />
      <Wheel x={56} />
    </g>
  )
}

/** The pond ferry. Nine minutes, hedge to hedge. */
export function Ferry() {
  return (
    <g>
      <path d="M18 -78H40V-52H18Z" fill={COUNCIL.stamp} />
      <path d="M18 -78H40V-70H18Z" fill={PROPS.iron} />
      <path d="M22 -92Q34 -108 50 -98Q66 -108 74 -94" fill="none" stroke={COUNCIL.haze} strokeWidth="8" strokeLinecap="round" />
      <rect x="-52" y="-56" width="104" height="32" rx="4" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="4" />
      {[-36, -10, 16].map(x => <circle key={x} cx={x + 5} cy="-40" r="7" fill={PROPS.waterDeep} />)}
      <path d="M-90 -26H88L66 6H-66Z" fill={COUNCIL.stamp} stroke={PROPS.iron} strokeWidth="4" strokeLinejoin="round" />
      <path d="M-80 -14H80" stroke={COUNCIL.white} strokeWidth="6" />
      <path d="M-76 -28V-84" stroke={PROPS.iron} strokeWidth="4" />
      <path d="M-76 -84L-46 -74L-76 -64Z" fill={COUNCIL.mustard} />
    </g>
  )
}
