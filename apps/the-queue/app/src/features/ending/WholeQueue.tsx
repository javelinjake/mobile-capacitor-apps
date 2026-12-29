import type { ComponentType, CSSProperties, Ref } from 'react'
import type { Credit } from './credits'
import { Door, Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'
import { Bypass } from '@/components/places/Bypass'
import { Channel } from '@/components/places/Channel'
import { Coast } from '@/components/places/Coast'
import { HighStreet } from '@/components/places/HighStreet'
import { CREDITS } from './credits'

/** The picture's size: what fits on the screen, and the whole walk. */
export const VIEW = 390
export const WALK = 3445
const HEIGHT = 844
const GROUND = 620
const SCALE = 1.5
const APART = 33
const SCENERY = 1.4
const PANEL = VIEW * SCENERY

type AnyPlace = ComponentType<{ rows: number }>
/** What they walk past, in order, after the door. */
const TOWN: { x: number, Place: AnyPlace }[] = [{ x: 330, Place: HighStreet }, { x: 330 + PANEL, Place: Bypass }]
const SEA: { x: number, Place: AnyPlace }[] = [{ x: 330 + PANEL * 2, Place: Coast }, { x: 330 + PANEL * 3, Place: Channel }]
/** The sea comes in from one side and goes out at the other, instead of starting and stopping. */
const [SEA_FROM, SEA_TO] = [330 + PANEL * 2, 330 + PANEL * 4]
const SHORE = `M${SEA_FROM} ${GROUND}Q${SEA_FROM + 20} ${GROUND - 260} ${SEA_FROM + 240} -600H${SEA_TO - 240}Q${SEA_TO - 20} ${GROUND - 260} ${SEA_TO} ${GROUND}Z`

/** Somebody with a name stands here, so nobody else does. */
const isTaken = (x: number) => CREDITS.some(credit => Math.abs(credit.x - x) < APART * 0.75)
const YOU = CREDITS.at(-1)!.x
/** Drawn from the back, so nobody's bag is behind the next person along. */
const CROWD = Array.from({ length: Math.floor((YOU - 60 - 150) / APART) }, (_, index) => ({ index, x: 150 + index * APART })).filter(({ x }) => !isTaken(x)).reverse()

function Panels({ places }: { places: typeof TOWN }) {
  return places.map(({ x, Place }) => (
    <svg key={x} x={x} y={-600} width={PANEL} height={GROUND + 600} viewBox={`0 ${-(GROUND + 600) / SCENERY} ${VIEW} ${(GROUND + 600) / SCENERY}`}><Place rows={1} /></svg>
  ))
}

function Gull() {
  return (
    <g>
      <path d="M-3 -9V0M4 -9V0" className="stroke-ink" strokeWidth="2.5" />
      <path d="M-15 -34a7 7 0 0 1 14 0Q2 -26 12 -24L25 -20Q18 -8 4 -8Q-13 -8 -14 -22Z" className="fill-white stroke-ink" strokeWidth="2" strokeLinejoin="round" />
      <path d="M-2 -21Q8 -24 25 -20Q14 -13 4 -14Z" className="fill-ink" />
      <path d="M-14 -36L-24 -32L-14 -31Z" className="fill-door" />
      <circle cx="-9" cy="-35" r="1.6" className="fill-ink" />
    </g>
  )
}

function TallMan() {
  return (
    <g>
      <path d="M-9 -44H9V0H-9Z" className="fill-ink" />
      <Person y={-40} look="hat" />
    </g>
  )
}

function Somebody({ credit: { id, x } }: { credit: Credit }) {
  const place = { x, y: GROUND, scale: SCALE }
  if (id === 'gull' || id === 'tall-man')
    return <g transform={`translate(${x} ${GROUND}) scale(${SCALE})`}>{id === 'gull' ? <Gull /> : <TallMan />}</g>
  return <Person {...place} look={id === 'uncle' ? 'tea' : id === 'you' ? 'apron' : id === 'maker' ? 'bobble' : 'hi-vis'} />
}

function Caption({ credit: { id, name, line, x } }: { credit: Credit }) {
  const above = id === 'tall-man' ? 200 : 122
  return (
    <li className="absolute flex w-max -translate-x-1/2 flex-col items-center" style={{ left: `${x / WALK * 100}%`, bottom: `${(HEIGHT - GROUND + above) / HEIGHT * 100}%` }}>
      <div className="max-w-60 rounded-field bg-white px-4 py-3 text-center text-balance">
        <p className="text-xl font-black leading-[1.2]">{name}</p>
        {line === undefined ? null : <p className="text-[1.0625rem] font-semibold leading-[1.3]">{line}</p>}
      </div>
      <svg viewBox="0 0 26 20" width="26" height="20" aria-hidden="true" className="-mt-px fill-white"><path d="M0 0H26L13 20Z" /></svg>
    </li>
  )
}

/** All of it, in one long picture, from the door to you. */
export function WholeQueue({ ref, style }: { ref?: Ref<HTMLDivElement>, style?: CSSProperties }) {
  return (
    <div ref={ref} className="absolute bottom-0 left-0 will-change-transform" style={{ width: `${WALK / VIEW * 100}%`, aspectRatio: WALK / HEIGHT, ...style }}>
      <svg viewBox={`0 0 ${WALK} ${HEIGHT}`} className="block h-full w-full overflow-visible" aria-hidden="true">
        <clipPath id="shore"><path d={SHORE} /></clipPath>
        <Panels places={TOWN} />
        <g clipPath="url(#shore)"><Panels places={SEA} /></g>
        <Door x={70} y={GROUND} scale={1.55} />
        <path d={`M-400 ${GROUND + 3}H${WALK + 400}`} className="stroke-ink" strokeWidth="7" />
        {CROWD.map(({ index, x }) => <Person key={index} x={x} y={GROUND} scale={SCALE} look={lookOf(index)} />)}
        {CREDITS.map(credit => <Somebody key={credit.id} credit={credit} />)}
      </svg>
      <ol aria-label="Credits">{CREDITS.map(credit => <Caption key={credit.id} credit={credit} />)}</ol>
    </div>
  )
}
