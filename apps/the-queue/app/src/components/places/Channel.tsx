import { Person } from '@/components/Person'
import { lookOf } from '@/components/person-shapes'
import { WAVE } from './Coast'

/** Higher rows are for tall phones. */
const WAVES = Array.from({ length: 14 }, (_, index) => `M${(index * 80) % 330} ${-88 - ((index * 45) % 130) - (index > 8 ? 130 : 0)}${WAVE}`).join('')
const ON_DECK = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

/** The sea, and a ferry with some of the queue on it. It really is going somewhere. */
export function Channel() {
  return (
    <>
      <path d="M-400 -700H790V-71H-400Z" className="fill-brolly" />
      <path d={WAVES} className="washes fill-none stroke-white opacity-70" strokeWidth="4" strokeLinecap="round" />
      <g className="sails">
        <path d="M43 -143H347L321 -97H76Z" className="fill-white" />
        <path d="M95 -180H290V-143H95Z" className="fill-white" />
        <path d="M238 -214H266V-178H238Z" className="fill-door" />
        {ON_DECK.map(slot => <Person key={slot} look={lookOf(slot + 8)} x={108 + slot * 21.7} y={-145} scale={0.54} />)}
        <path d="M43 -143H347" className="stroke-ink" strokeWidth="5" />
      </g>
    </>
  )
}
