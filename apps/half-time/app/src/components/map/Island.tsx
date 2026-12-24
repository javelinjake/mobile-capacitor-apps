import type { TownState } from './town-state'
import { TOWNS } from '@ld/half-time-core'
import { memo, useRef } from 'react'
import { DAM, GAS_STATION, ISLAND, LINES, TOWN_PLACES, WIND_FARM } from './geometry'
import { TownMark, TownName } from './TownMark'
import { useSpeed } from './use-speed'

export type Mood = 'fine' | 'low' | 'dark'

const FLOW: Record<Mood, string> = { fine: 'stroke-reservoir', low: 'stroke-drifting', dark: 'stroke-alarm' }

interface IslandProps {
  towns: TownState[]
  mood: Mood
  /** How fast the lines flow, where 1 is a quiet country. */
  flow: number
  /** How fast the wind farm turns. 0 when it has switched itself off. */
  wind: number
  label: string
  /** Cut in close, for a bigger screen. */
  isClose?: boolean
}

const Land = memo(() => (
  <>
    <path d={ISLAND} className="fill-white" />
    <path d={LINES.join('')} className="fill-none stroke-night" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
  </>
))

function Flow({ mood, speed }: { mood: Mood, speed: number }) {
  const lines = useRef<SVGPathElement>(null)
  useSpeed(lines, speed)
  return <path ref={lines} d={LINES.join('')} className={`flowing fill-none ${FLOW[mood]}`} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="2 10" />
}

function WindFarm({ speed }: { speed: number }) {
  const blades = useRef<SVGPathElement>(null)
  useSpeed(blades, speed)
  const { x, y } = WIND_FARM
  const isOff = speed === 0
  return (
    <g strokeWidth="4" strokeLinecap="round" className="stroke-white">
      <circle cx={x} cy={y} r="22" className="fill-night stroke-none" />
      <path d={`M${x} ${y - 2}V${y + 13}`} />
      <path ref={blades} d={`M${x} ${y - 2}V${y - 16}M${x} ${y - 2}L${x + 12} ${y + 5}M${x} ${y - 2}L${x - 12} ${y + 5}`} className={`turning ${isOff ? 'stroke-alarm' : ''}`} style={{ transformOrigin: `${x}px ${y - 2}px` }} />
    </g>
  )
}

const OtherPower = memo(() => (
  <>
    <g transform={`translate(${GAS_STATION.x} ${GAS_STATION.y})`}>
      <circle r="22" className="fill-night" />
      <path d="M0 -13Q13 0 8 9Q0 16 -8 9Q-12 1 -5 -3Q-1 -6 0 -13Z" className="fill-filament" />
    </g>
    <g transform={`translate(${DAM.x} ${DAM.y})`}>
      <circle r="22" className="fill-night" />
      <path d="M0 -14Q12 2 8 9Q0 16 -8 9Q-12 2 0 -14Z" className="fill-reservoir" />
    </g>
  </>
))

/** The whole country: a wind farm, a gas station, a dam and six towns, and the lines between them. */
export function Island({ towns, mood, flow, wind, label, isClose = false }: IslandProps) {
  return (
    <svg viewBox={isClose ? '14 0 366 226' : '0 0 390 226'} role="img" aria-label={label} className="h-full w-full">
      <Land />
      <Flow mood={mood} speed={flow} />
      <WindFarm speed={wind} />
      <OtherPower />
      {TOWNS.map((name, index) => <TownMark key={name} place={TOWN_PLACES[name]} {...towns[index]!} />)}
      {TOWNS.map(name => <TownName key={name} name={name} place={TOWN_PLACES[name]} />)}
    </svg>
  )
}
