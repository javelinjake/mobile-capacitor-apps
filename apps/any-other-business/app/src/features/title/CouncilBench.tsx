import type { RegularId } from '@ld/any-other-business-core'
import { BIRDS } from '@/components/birds/birds'
import { LittleDuck } from '@/components/MeterIcon'
import { COUNCIL, PAINT, PROPS } from '@/components/palette'

/** Everybody who’s turned up, back row first. */
const SEATED: { id: RegularId, x: number, y: number, scale: number }[] = [
  { id: 'anand', x: -34, y: 92, scale: 0.62 },
  { id: 'brenda', x: 60, y: 66, scale: 0.66 },
  { id: 'dot', x: 222, y: 92, scale: 0.6 },
  { id: 'rook', x: 160, y: 62, scale: 0.68 },
  { id: 'gerald', x: 84, y: 72, scale: 0.8 },
]

const FOLDS = [32, 86, 140, 194, 248, 302, 356]

function Crest() {
  return (
    <g transform="translate(195 356)">
      <path d="M-40 -34H40V8Q40 34 0 46Q-40 34 -40 8Z" fill={COUNCIL.paper} />
      <path d="M-32 -26H32V7Q32 27 0 37Q-32 27 -32 7Z" fill={COUNCIL.chamber} />
      <g transform="translate(-22 -22) scale(1.02)"><LittleDuck /></g>
    </g>
  )
}

function Gavel() {
  return (
    <g transform="translate(312 250)">
      <path d="M-30 12h52" stroke={PAINT.bark} strokeWidth="9" strokeLinecap="round" />
      <rect x="-36" y="-10" width="28" height="22" rx="4" fill={PAINT.oak} />
      <path d="M-10 0L34 -14" stroke={PAINT.oak} strokeWidth="7" strokeLinecap="round" />
    </g>
  )
}

function GlassOfWater() {
  return (
    <g transform="translate(66 246)">
      <path d="M-14 16L-11 -16H11L14 16Z" fill={PROPS.glass} />
      <path d="M-13 4L-14 16H14L13 4Z" fill={PROPS.water} />
    </g>
  )
}

/**
 * The council, waiting. The birds and the table always fit, as big as the width or height allows. The cloth and the
 * floor carry on past them for whoever holds this to cut off.
 */
export function CouncilBench({ className }: { className: string }) {
  return (
    <svg viewBox="0 58 390 246" preserveAspectRatio="xMidYMin meet" className={`overflow-visible ${className}`} role="img" aria-label="Five birds behind a council table, with a duck in the chair">
      <path d="M-200 300Q195 264 590 300V900H-200Z" fill={COUNCIL.corridor} />
      {SEATED.map(({ id, x, y, scale }) => {
        const Bird = BIRDS[id]
        return <g key={id} transform={`translate(${x} ${y}) scale(${scale})`}><Bird /></g>
      })}
      <path d="M-200 262H590V292H-200Z" fill={PROPS.tableEdge} />
      <path d="M-200 262H590V270H-200Z" fill={PROPS.tableTop} />
      <path d="M-200 292H590V900H-200Z" fill={PROPS.cloth} />
      <path d="M-200 292H590V304H-200Z" fill={PROPS.clothShade} />
      {FOLDS.map(x => <path key={x} d={`M${x} 304V900`} stroke={PROPS.clothFold} strokeWidth="5" />)}
      <Crest />
      <Gavel />
      <GlassOfWater />
    </svg>
  )
}
