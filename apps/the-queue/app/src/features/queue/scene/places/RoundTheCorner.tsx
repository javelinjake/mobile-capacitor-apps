import { Door, Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'
import { CORNER } from '../layout'

/** The first eight, still by the door. */
const BY_THE_DOOR = [0, 1, 2, 3, 4, 5, 6, 7]
const WINDOWS = [17, 63, 108, 154]

/** The building the door's in, and a sign, for anyone who wasn't sure. */
export function RoundTheCorner() {
  return (
    <g transform={`translate(0 ${-CORNER.above})`}>
      <path d="M-400 -129H206V2H-400Z" className="fill-brick" />
      {WINDOWS.map(x => <path key={x} d={`M${x} -111h26v32h-26zM${x} -59h26v32h-26z`} className="fill-window" />)}
      <Door x={37} scale={0.67} />
      {BY_THE_DOOR.map(slot => <Person key={slot} look={lookOf(slot + 8)} x={76 + slot * 17.3} scale={0.71} />)}
      <path d="M334 -90V-4" className="stroke-ink" strokeWidth="5" />
      <path d="M295 -118H373V-90H295Z" className="fill-white stroke-ink" strokeWidth="5" />
      <text x="334" y="-98.5" textAnchor="middle" className="fill-ink text-[1rem] font-black">QUEUE</text>
    </g>
  )
}
