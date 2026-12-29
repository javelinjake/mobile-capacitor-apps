import type { CSSProperties } from 'react'
import type { Colour, Look, Shape } from './person-shapes'
import { memo } from 'react'
import { BODY, carriedBy, CHILD_SCALE, DOOR, OPEN_DOOR, TEA_TABLE } from './person-shapes'

const FILL: Record<Colour, string> = { ink: 'fill-ink', white: 'fill-white', queue: 'fill-queue', door: 'fill-door', brolly: 'fill-brolly', bobble: 'fill-bobble', dog: 'fill-dog' }
const STROKE: Record<Colour, string> = { ink: 'stroke-ink', white: 'stroke-white', queue: 'stroke-queue', door: 'stroke-door', brolly: 'stroke-brolly', bobble: 'stroke-bobble', dog: 'stroke-dog' }

function Shapes({ shapes }: { shapes: Shape[] }) {
  return shapes.map(({ d, fill, stroke, strokeWidth }) => (
    <path key={d} d={d} className={`${fill ? FILL[fill] : 'fill-none'} ${stroke ? STROKE[stroke] : ''}`} strokeWidth={strokeWidth} />
  ))
}

interface Placed {
  /** Where their feet are. */
  x?: number
  y?: number
  scale?: number
}

const place = ({ x = 0, y = 0, scale = 1 }: Placed) => `translate(${x} ${y})${scale === 1 ? '' : ` scale(${scale})`}`

interface PersonProps extends Placed {
  look?: Look
  /** Somebody new walks in, from the right (1) or the left (-1). */
  walksFrom?: number
}

/** Somebody waiting. Everybody in the game is one of these. */
export const Person = memo(({ look = 'plain', x, y, scale = 1, walksFrom = 0 }: PersonProps) => {
  const size = look === 'child' ? scale * CHILD_SCALE : scale
  const drawn = (
    <>
      <path d={BODY} className="fill-ink" />
      <Shapes shapes={carriedBy(look)} />
    </>
  )
  return (
    <g transform={place({ x, y, scale: size })}>
      {walksFrom === 0 ? drawn : <g className="walk-in" style={{ '--from': `${walksFrom * 60}px` } as CSSProperties}>{drawn}</g>}
    </g>
  )
})

/** You, with your tea table beside you. The white edge stands you out from the crowd behind. */
export const TeaSeller = memo((placed: Placed) => (
  <g transform={place(placed)}>
    {[BODY, null].map(body => (
      <path key={body} d={body ?? TEA_TABLE.edge} transform={body ? undefined : 'translate(40 0)'} className="fill-white stroke-white" strokeWidth="6" strokeLinejoin="round" />
    ))}
    <Person look="apron" />
    <g transform="translate(40 0)">
      <Shapes shapes={TEA_TABLE.shapes} />
      <text y="-5.5" textAnchor="middle" className="fill-white text-[1rem] font-black">TEA</text>
    </g>
  </g>
))

/** The door, always the same red. Open, it's dark inside. */
export function Door({ isOpen = false, ...placed }: Placed & { isOpen?: boolean }) {
  return <g transform={place(placed)}><Shapes shapes={isOpen ? OPEN_DOOR : DOOR} /></g>
}
