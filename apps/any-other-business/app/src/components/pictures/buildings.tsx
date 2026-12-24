import { COUNCIL, PAINT, PROPS } from '../palette'

/** A front door, in whichever blue it is. */
export function Door({ hasWall = true }: { hasWall?: boolean }) {
  return (
    <g>
      {hasWall
        ? (
            <>
              <path d="M-90 0V-190H90V0Z" fill={PROPS.brick} />
              <path d="M-90 -152H90M-90 -114H90M-90 -76H90M-90 -38H90M-64 -190V-152M64 -152V-114M-64 -114V-76M64 -76V-38M-64 -38V0" stroke={PROPS.brickShade} strokeWidth="4" />
            </>
          )
        : null}
      <path d="M-50 0V-158H50V0Z" fill={COUNCIL.white} />
      <path d="M-40 0V-148H40V0Z" fill={COUNCIL.chamber} />
      <path d="M-28 -136H-6V-88H-28ZM6 -136H28V-88H6ZM-28 -62H-6V-16H-28ZM6 -62H28V-16H6Z" fill={COUNCIL.shade} />
      <rect x="-14" y="-80" width="28" height="9" rx="2" fill={COUNCIL.mustard} />
      <circle cx="30" cy="-74" r="5" fill={COUNCIL.mustard} />
      <path d="M-60 0H60V10H-60Z" fill={PROPS.stone} />
    </g>
  )
}

function Cross({ x, y }: { x: number, y: number }) {
  return <path d={`M${x} ${y}V${y - 22}M${x - 7} ${y - 14}H${x + 7}`} stroke={COUNCIL.mustard} strokeWidth="5" />
}

/** St Drake’s. The hole in the roof is original. */
export function Church({ hasHole = false }: { hasHole?: boolean }) {
  return (
    <g>
      <path d="M-20 0V-74L96 -74V0Z" fill={COUNCIL.paper} />
      <path d="M-26 -72L-6 -118H82L104 -72Z" fill={PROPS.stoneShade} />
      {hasHole ? <path d="M28 -104L42 -110L58 -102L64 -88L48 -82L32 -88Z" fill={PROPS.night} /> : null}
      <path d="M-84 0V-128H-20V0Z" fill={COUNCIL.white} stroke={PROPS.stoneShade} strokeWidth="2" />
      <path d="M-90 -126L-52 -206L-14 -126Z" fill={PROPS.stoneShade} />
      <Cross x={-52} y={-204} />
      <circle cx="-52" cy="-100" r="13" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="3" />
      <path d="M-52 -108V-100H-46" fill="none" stroke={PROPS.iron} strokeWidth="3" />
      <path d="M-66 0V-40Q-52 -62 -38 -40V0Z" fill={PAINT.oak} />
      {[4, 38, 72].map(x => <path key={x} d={`M${x} -16V-44Q${x + 8} -58 ${x + 16} -44V-16Z`} fill={PROPS.waterDeep} />)}
    </g>
  )
}

const SPIRES = [
  { x: -96, wide: 34, high: 150 },
  { x: -58, wide: 40, high: 200 },
  { x: 58, wide: 40, high: 200 },
  { x: 96, wide: 34, high: 150 },
  { x: 0, wide: 58, high: 250 },
]

/** It only needed a roof. */
export function Cathedral() {
  return (
    <g>
      <path d="M-128 0V-104H128V0Z" fill={PROPS.stone} />
      <path d="M-134 -102L-112 -130H112L134 -102Z" fill={PROPS.stoneShade} />
      {SPIRES.map(({ x, wide, high }) => (
        <g key={x}>
          <path d={`M${x - wide / 2} 0V${-high * 0.62}H${x + wide / 2}V0Z`} fill={PROPS.stone} stroke={PROPS.stoneShade} strokeWidth="2" />
          <path d={`M${x - wide / 2 - 5} ${-high * 0.62}L${x} ${-high}L${x + wide / 2 + 5} ${-high * 0.62}Z`} fill={PROPS.stoneShade} />
          <path d={`M${x - 7} ${-high * 0.4}V${-high * 0.5}Q${x} ${-high * 0.56} ${x + 7} ${-high * 0.5}V${-high * 0.4}Z`} fill={COUNCIL.mustard} />
          <Cross x={x} y={-high + 2} />
        </g>
      ))}
      <circle cx="0" cy="-92" r="19" fill={PROPS.waterDeep} stroke={COUNCIL.white} strokeWidth="5" />
      <path d="M0 -111V-73M-19 -92H19" stroke={COUNCIL.white} strokeWidth="4" />
      <path d="M-20 0V-44Q0 -70 20 -44V0Z" fill={PAINT.oak} />
    </g>
  )
}

const WINDOWS = [-104, -68, -32, 32, 68, 104]

/** Mr Featherstone’s manor. Visible from space, at the council’s expense. */
export function Manor() {
  return (
    <g>
      <path d="M-130 0V-110H130V0Z" fill={COUNCIL.sand} />
      <path d="M-140 -108L-120 -138H120L140 -108Z" fill={PAINT.waistcoat} />
      <path d="M-34 0V-128L0 -160L34 -128V0Z" fill={PAINT.cream} />
      {WINDOWS.map(x => (
        <g key={x} fill={COUNCIL.mustard} stroke={PAINT.waistcoat} strokeWidth="3">
          <rect x={x - 11} y="-94" width="22" height="30" />
          <rect x={x - 11} y="-48" width="22" height="30" />
        </g>
      ))}
      <path d="M-15 0V-46Q0 -64 15 -46V0Z" fill={PAINT.waistcoat} />
      <circle cx="0" cy="-104" r="13" fill={PAINT.teal} stroke={COUNCIL.mustard} strokeWidth="5" />
    </g>
  )
}

/** Red and white, and thirty miles from any actual sea. */
export function Lighthouse() {
  return (
    <g>
      <path d="M-14 -150L-150 -196V-116ZM14 -150L110 -186V-120Z" fill={COUNCIL.mustard} opacity="0.45" />
      <path d="M-30 0L-18 -132H18L30 0Z" fill={COUNCIL.white} />
      <path d="M-27.300 -30L-24.200 -64H24.200L27.300 -30ZM-21.300 -96L-18 -132H18L21.300 -96Z" fill={COUNCIL.stamp} />
      <rect x="-24" y="-140" width="48" height="9" rx="2" fill={PROPS.iron} />
      <rect x="-14" y="-164" width="28" height="25" fill={COUNCIL.mustard} />
      <path d="M-20 -163L0 -182L20 -163Z" fill={COUNCIL.stamp} />
    </g>
  )
}
