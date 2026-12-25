import type { CarId } from '@ld/two-point-two-core'
import { DRAWINGS } from './bodies'
import { Wheel } from './Wheel'

/** Where the road is under a car, from its own middle. */
export const GROUND = 50

/** One of the cars, round its own middle. `hasLostWheel` leaves the back one off and sits that corner on the road. */
export function Car({ car, hasLostWheel = false }: { car: CarId, hasLostWheel?: boolean }) {
  const { body, wheels: [front, back] } = DRAWINGS[car]
  // It turns about the wheel it still has, until the back of it is on the ground.
  const tilt = hasLostWheel ? `rotate(${Math.round(Math.atan2(GROUND - 22, back.x - front.x) * 180 / Math.PI)} ${front.x} ${front.y})` : undefined
  return (
    <g transform={tilt}>
      {body}
      <g transform={`translate(${front.x} ${front.y})`}><Wheel radius={front.radius} /></g>
      {hasLostWheel ? null : <g transform={`translate(${back.x} ${back.y})`}><Wheel radius={back.radius} /></g>}
    </g>
  )
}

/** The front of the garages: thin lines all the way along. */
export function PitWall({ from, to, height }: { from: number, to: number, height: number }) {
  const lines = Array.from({ length: Math.ceil((to - from) / 40) + 1 }, (_, index) => `M${from + index * 40} -400V${height}`)
  return <path d={lines.join('')} className="stroke-line" strokeWidth="2" fill="none" />
}

/** The road, with a white line along it. It carries on past the sides, for a screen wider than the drawing. */
export function PitRoad({ from, to, y, depth }: { from: number, to: number, y: number, depth: number }) {
  return (
    <>
      <rect x={from} y={y} width={to - from} height={depth} className="fill-road" />
      <path d={`M${from} ${y}H${to}`} className="stroke-tar" strokeWidth="5" />
      <path d={`M${from} ${y + 38}H${to}`} className="stroke-white" strokeWidth="7" />
    </>
  )
}

/** The road under a parked car, and how much is kept in view above and below it. */
const ROAD = 116
const SCENE_HEIGHT = 194

/**
 * The car standing in its box, all of it, at the bottom of whatever room there is. The wall and the road carry on past the
 * edges.
 */
export function PitScene({ car, label }: { car: CarId, label: string }) {
  return (
    <svg viewBox={`0 0 390 ${SCENE_HEIGHT}`} preserveAspectRatio="xMidYMax meet" overflow="visible" className="absolute inset-0 h-full w-full" role="img" aria-label={label}>
      <PitWall from={-400} to={800} height={ROAD} />
      <PitRoad from={-400} to={800} y={ROAD} depth={400} />
      <g transform={`translate(209 ${ROAD + 20 - GROUND})`}><Car car={car} /></g>
    </svg>
  )
}
