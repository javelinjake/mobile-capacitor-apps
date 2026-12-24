import type { Layout } from './layout'
import { Door, Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'
import { CORNER } from './layout'

function OutsideTheDoor({ y }: { y: number }) {
  return <g className="row-moves" style={{ transform: `translate(52px, ${y}px)` }}><Door scale={1.1} /></g>
}

/** The first eight, still by the door. */
const BY_THE_DOOR = [0, 1, 2, 3, 4, 5, 6, 7]
const WINDOWS = [17, 63, 108, 154]

function RoundTheCorner({ y }: { y: number }) {
  return (
    <g className="row-moves" style={{ transform: `translate(0, ${y - CORNER.above}px)` }}>
      <path d="M-400 -129H206V2H-400Z" className="fill-brick" />
      {WINDOWS.map(x => <path key={x} d={`M${x} -111h26v32h-26zM${x} -59h26v32h-26z`} className="fill-window" />)}
      <Door x={37} scale={0.67} />
      {BY_THE_DOOR.map(slot => <Person key={slot} look={lookOf(slot + 8)} x={76 + slot * 17.3} scale={0.71} />)}
      <path d="M334 -90V-4" className="stroke-ink" strokeWidth="5" />
      <path d="M295 -118H373V-90H295Z" className="fill-white stroke-ink" strokeWidth="5" />
      <text x="334" y="-98.500" textAnchor="middle" className="fill-ink text-[1rem] font-black">QUEUE</text>
    </g>
  )
}

/** What's behind the queue. It's placed from the feet of the first row, so it moves back as the queue folds. */
export function Scenery({ place, layout }: { place: number, layout: Layout }) {
  const y = layout.rows[0]?.y ?? 0
  if (place === 0)
    return <OutsideTheDoor y={y} />
  if (place === 1)
    return <RoundTheCorner y={y} />
  return null
}
