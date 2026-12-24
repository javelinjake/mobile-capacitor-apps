import { COUNCIL, PAINT, PROPS } from '../palette'

/** The memorial bench, facing whichever way it is facing. */
export function Bench() {
  return (
    <g>
      <path d="M-62 0V-40M62 0V-40M-62 -36L-70 -92M62 -36L70 -92" stroke={PROPS.iron} strokeWidth="8" strokeLinecap="round" />
      <path d="M-76 -46H76V-34H-76Z" fill={PROPS.tableTop} />
      <path d="M-80 -92H80V-80H-80ZM-78 -72H78V-60H-78Z" fill={PROPS.tableTop} />
      <rect x="-20" y="-91" width="40" height="10" rx="2" fill={COUNCIL.mustard} />
    </g>
  )
}

/** A cake on a table, on the high ground. */
export function CakeTable() {
  return (
    <g>
      <path d="M-86 -62H86L92 0H-92Z" fill={COUNCIL.white} />
      <path d="M-86 -62H86L87.500 -46Q70 -34 58 -46Q44 -34 29 -46Q14 -34 0 -46Q-14 -34 -29 -46Q-44 -34 -58 -46Q-70 -34 -87.500 -46Z" fill={COUNCIL.stamp} />
      <path d="M-10 -62V-72H10V-62Z" fill={PROPS.stoneShade} />
      <ellipse cx="0" cy="-74" rx="52" ry="7" fill={PROPS.stone} />
      <path d="M-40 -78V-122Q0 -136 40 -122V-78Q0 -70 -40 -78Z" fill={PROPS.sponge} />
      <path d="M-40 -100Q0 -90 40 -100V-92Q0 -82 -40 -92Z" fill={COUNCIL.stamp} />
      <path d="M-42 -122Q0 -140 42 -122Q42 -108 30 -112Q20 -102 8 -110Q-6 -100 -18 -110Q-32 -102 -42 -110Z" fill={COUNCIL.white} />
      <circle cx="0" cy="-136" r="8" fill={PAINT.comb} />
    </g>
  )
}

/** A hole called Alan. */
export function Pothole() {
  return (
    <g>
      <ellipse cx="0" cy="-14" rx="92" ry="22" fill={PROPS.iron} />
      <ellipse cx="4" cy="-10" rx="74" ry="14" fill={PAINT.soot} />
      <g strokeWidth="5" strokeLinecap="round" fill="none" stroke={PROPS.grass}>
        <path d="M-34 -12Q-38 -40 -30 -58M-4 -8Q-2 -44 -8 -72M26 -10Q30 -36 24 -54" />
      </g>
      {[[-30, -62], [-8, -76], [24, -58]].map(([x, y], index) => (
        <g key={x}>
          <circle cx={x} cy={y} r="12" fill={[COUNCIL.stamp, COUNCIL.white, PAINT.headscarf][index]} />
          <circle cx={x} cy={y} r="5" fill={COUNCIL.mustard} />
        </g>
      ))}
      <path d="M66 -8L80 -66H90L104 -8Z" fill={PAINT.bill} />
      <path d="M72 -32H98L94 -48H76Z" fill={COUNCIL.white} />
    </g>
  )
}

function WavySign({ x, y, turn }: { x: number, y: number, turn: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${turn})`}>
      <path d="M0 0V-60" stroke={PROPS.tableEdge} strokeWidth="6" />
      <rect x="-30" y="-92" width="60" height="36" rx="4" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="3" />
      <path d="M-20 -68q5 -8 10 0t10 0t10 0t10 0M-20 -79q5 -8 10 0t10 0t10 0t10 0" fill="none" stroke={PROPS.waterDeep} strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}

/** One sign, up. */
export function LakeSign() {
  return <WavySign x={0} y={0} turn={0} />
}

/** Four hundred signs, down. The rest are underneath. */
export function BinOfSigns() {
  return (
    <g>
      <WavySign x={-24} y={-60} turn={-24} />
      <WavySign x={26} y={-60} turn={22} />
      <WavySign x={0} y={-68} turn={-3} />
      <path d="M-46 -78H46L38 0H-38Z" fill={PROPS.stoneShade} />
      <path d="M-24 -66L-20 -10M0 -66V-10M24 -66L20 -10" stroke={PROPS.road} strokeWidth="6" />
      <rect x="-52" y="-86" width="104" height="12" rx="4" fill={PROPS.road} />
    </g>
  )
}

/** One each, for forty ducks. */
export function BallotBox() {
  return (
    <g>
      <path d="M-16 -98L22 -106L30 -66L-8 -58Z" fill={COUNCIL.white} stroke={PROPS.iron} strokeWidth="3" strokeLinejoin="round" />
      <path d="M0 -94L14 -78M14 -97L1 -75" stroke={COUNCIL.chamber} strokeWidth="5" strokeLinecap="round" />
      <path d="M-56 -72H56V0H-56Z" fill={PROPS.iron} />
      <path d="M-62 -80H62V-66H-62Z" fill={PROPS.road} />
      <path d="M-26 -76H34V-71H-26Z" fill={PAINT.soot} />
      <rect x="-32" y="-48" width="64" height="32" rx="3" fill={COUNCIL.paper} />
      <path d="M-20 -38H8M-20 -28H-2" stroke={PROPS.stoneShade} strokeWidth="4" />
      <rect x="14" y="-40" width="12" height="12" fill="none" stroke={PROPS.iron} strokeWidth="3" />
    </g>
  )
}

/** June. The scone is doing a lot of work. */
export function Calendar() {
  return (
    <g>
      <rect x="-68" y="-170" width="136" height="170" rx="5" fill={COUNCIL.paper} stroke={PROPS.iron} strokeWidth="4" />
      <rect x="-58" y="-156" width="116" height="84" fill={COUNCIL.blush} />
      <path d="M-24 -72Q-28 -118 0 -122Q28 -118 24 -72Z" fill={COUNCIL.chamber} />
      <path d="M-10 -122L0 -96L10 -122Z" fill={COUNCIL.white} />
      <circle cx="0" cy="-134" r="15" fill={COUNCIL.white} />
      <path d="M-13 -136Q-26 -137 -28 -131Q-24 -125 -12 -129Z" fill={PAINT.bill} />
      <circle cx="-5" cy="-138" r="2.5" fill={COUNCIL.ink} />
      <path d="M-20 -84Q-22 -98 0 -98Q22 -98 20 -84Q22 -74 0 -74Q-22 -74 -20 -84Z" fill={PROPS.sponge} />
      <path d="M-20 -86Q0 -78 20 -86" fill="none" stroke={COUNCIL.stamp} strokeWidth="4" />
      {[-58, -44, -30].map(y => <path key={y} d={`M-54 ${y}H54`} stroke={PROPS.stoneShade} strokeWidth="6" strokeDasharray="9 7" />)}
      <circle cx="-34" cy="-170" r="5" fill={PROPS.stoneShade} />
      <circle cx="34" cy="-170" r="5" fill={PROPS.stoneShade} />
    </g>
  )
}

/** The chair. Everybody wants it until they’ve sat in it. */
export function Chair() {
  return (
    <g>
      <path d="M-34 0V-54M34 0V-54" stroke={PROPS.tableEdge} strokeWidth="10" strokeLinecap="round" />
      <path d="M-44 -54V-154Q-44 -186 0 -190Q44 -186 44 -154V-54Z" fill={PROPS.tableTop} />
      <path d="M-32 -60V-148Q-32 -172 0 -175Q32 -172 32 -148V-60Z" fill={COUNCIL.stamp} />
      <path d="M-52 -66H52V-48H-52Z" fill={PROPS.clothShade} />
      <path d="M-54 -100H-42V-54H-54ZM42 -100H54V-54H42Z" fill={PROPS.tableEdge} />
      <circle cx="0" cy="-190" r="10" fill={COUNCIL.mustard} />
    </g>
  )
}

/** The chain of office, hung on whoever is wearing it. Drawn for a bird’s neck. */
export function ChainOfOffice() {
  return (
    <g>
      <path d="M92 142Q100 204 146 208Q190 204 196 142" fill="none" stroke={PROPS.gold} strokeWidth="13" />
      <path d="M92 142Q100 204 146 208Q190 204 196 142" fill="none" stroke={COUNCIL.mustard} strokeWidth="13" strokeDasharray="10 6" />
      <circle cx="146" cy="222" r="21" fill={PROPS.gold} />
      <circle cx="146" cy="219" r="21" fill={COUNCIL.mustard} />
      <path d="M146 205L149 214H159L151 220L154 230L146 224L138 230L141 220L133 214H143Z" fill={PROPS.gold} />
    </g>
  )
}

/** Two corners, one feather. Drawn for a duck’s head. */
export function AdmiralHat() {
  return (
    <g>
      <path d="M74 60Q92 4 138 0Q186 4 206 60Q140 34 74 60Z" fill={COUNCIL.ink} />
      <path d="M74 60Q140 34 206 60" fill="none" stroke={COUNCIL.mustard} strokeWidth="7" strokeLinecap="round" />
      <circle cx="140" cy="28" r="10" fill={COUNCIL.stamp} />
      <circle cx="140" cy="28" r="4" fill={COUNCIL.white} />
    </g>
  )
}

const SIGNATURES = [-196, -176, -156, -136, -116, -96, -76, -56, -36]

/** 340 names. Some of them are the same dog. */
export function Petition() {
  return (
    <g>
      <path d="M-54 -226H54V-8Q54 14 32 14H-32Q-54 14 -54 -8Z" fill={COUNCIL.paper} stroke={COUNCIL.haze} strokeWidth="3" />
      <ellipse cx="0" cy="-226" rx="62" ry="12" fill={PAINT.cream} stroke={PROPS.tableTop} strokeWidth="3" />
      <ellipse cx="0" cy="8" rx="62" ry="13" fill={PAINT.cream} stroke={PROPS.tableTop} strokeWidth="3" />
      {SIGNATURES.map((y, index) => (
        <path key={y} d={`M-40 ${y}q6 -10 12 0t12 0t12 0M12 ${y}q5 -9 10 0t10 0${index % 2 ? 't8 0' : ''}`} fill="none" stroke={index % 3 ? COUNCIL.chamber : COUNCIL.stamp} strokeWidth="4" strokeLinecap="round" />
      ))}
    </g>
  )
}

/** The surplus. */
export function Coins() {
  return (
    <g>
      {[-10, -24, -38, -52].map(y => <ellipse key={y} cx="-26" cy={y} rx="26" ry="10" fill={COUNCIL.mustard} stroke={PROPS.gold} strokeWidth="3" />)}
      {[-10, -24].map(y => <ellipse key={y} cx="28" cy={y} rx="26" ry="10" fill={COUNCIL.mustard} stroke={PROPS.gold} strokeWidth="3" />)}
    </g>
  )
}

/** Eleven seconds, seen by nine million. */
export function Play() {
  return (
    <g>
      <circle r="26" fill={COUNCIL.white} />
      <path d="M-8 -14L16 0L-8 14Z" fill={COUNCIL.stamp} />
    </g>
  )
}

/** Chips, for the meeting. */
export function Chips() {
  return (
    <g>
      <path d="M-20 -72L-14 -36M-6 -84L-4 -36M8 -82L6 -36M22 -70L16 -36" stroke={COUNCIL.mustard} strokeWidth="10" strokeLinecap="round" />
      <path d="M-30 -48H30L18 0H-18Z" fill={COUNCIL.white} />
      <path d="M-22 -48H-10L-8 0H-14ZM6 -48H18L12 0H6Z" fill={COUNCIL.stamp} />
    </g>
  )
}

/** On time, for once. */
export function Clock() {
  return (
    <g>
      <circle r="34" fill={COUNCIL.paper} stroke={PROPS.tableEdge} strokeWidth="8" />
      <path d="M0 -24V0H16" fill="none" stroke={COUNCIL.ink} strokeWidth="5" strokeLinecap="round" />
    </g>
  )
}

/** One sheet of by-laws, or of nothing. */
export function Sheet({ isBlank = false }: { isBlank?: boolean }) {
  return (
    <g>
      <rect x="-34" y="-92" width="68" height="92" rx="3" fill={COUNCIL.paper} stroke={COUNCIL.haze} strokeWidth="3" />
      {isBlank ? null : <path d="M-22 -74H8M-22 -60H22M-22 -46H22M-22 -32H22M-22 -18H12" stroke={COUNCIL.chamber} strokeWidth="5" />}
    </g>
  )
}

/** Tea, for whoever is really in charge. */
export function Teacup() {
  return (
    <g>
      <path d="M-22 -30H22Q22 -4 0 -4Q-22 -4 -22 -30Z" fill={COUNCIL.white} />
      <path d="M22 -26Q36 -26 32 -14Q28 -8 18 -10" fill="none" stroke={COUNCIL.white} strokeWidth="5" />
      <ellipse cx="0" cy="-3" rx="30" ry="5" fill={PROPS.glass} />
      <path d="M-8 -38Q-14 -46 -8 -54M6 -38Q0 -46 6 -54" fill="none" stroke={COUNCIL.haze} strokeWidth="4" strokeLinecap="round" />
    </g>
  )
}
