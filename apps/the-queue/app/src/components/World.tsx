import { Door, Person } from './Person'
import { lookOf } from './person-shapes'

const AROUND = 40
const EVERYBODY = Array.from({ length: AROUND - 1 }, (_, index) => index + 1)
const LAND = 'M118 74q28-16 50 2q-2 24-26 28q-6 26-30 18q-22-22 6-48zM206 92q30-12 46 12q6 36-18 48q-24-4-24-28q-14-16-4-32zM138 168q24-6 32 14q-8 20-24 18q-16-14-8-32z'

/** The whole world, with the queue all the way round it and the door where the ends meet. The middle's at 0. */
export function World() {
  return (
    <g>
      <circle r="94" className="fill-brolly" />
      <path d={LAND} transform="translate(-180 -134)" className="fill-bobble" />
      {EVERYBODY.map(slot => (
        <g key={slot} transform={`rotate(${slot * 360 / AROUND})`}><Person look={lookOf(slot + 7)} y={-96} scale={0.5} /></g>
      ))}
      <Door y={-95} scale={0.3} />
    </g>
  )
}
