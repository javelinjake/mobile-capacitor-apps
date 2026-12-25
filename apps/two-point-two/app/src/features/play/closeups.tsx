import type { CarId } from '@ld/two-point-two-core'
import type { ReactNode } from 'react'

/**
 * The corner of each car being worked on, close up. The wheel is the same size in the same place on all of them, because
 * they all stop exactly as fast. The body runs on past both sides of the screen, and its top is under the clock.
 */
const OUTLINE = { strokeWidth: 6, strokeLinejoin: 'round' } as const
/** The bottom edge of a body, with the arch the wheel sits in cut out of it. */
const ARCHED = 'V470H340Q330 330 195 330Q70 330 52 470H-700Z'

const RACER = (
  <>
    <path d="M-700 250L-10 120L120 96Q230 90 300 190L400 226H900V470H330Q320 330 195 330Q80 330 60 470H-700Z" className="fill-white stroke-tar" {...OUTLINE} />
    <path d="M-700 200L-10 330L62 420V467H-700Z" className="fill-pink" />
    <path d="M360 300H897V467H360Z" className="fill-pink" />
  </>
)

const VAN = (
  <>
    <path d={`M-700 30H900${ARCHED}`} className="fill-white stroke-tar" {...OUTLINE} />
    <path d="M-697 400H64Q54 432 50 467H-697ZM326 400H897V467H343Q340 432 326 400Z" className="fill-pink" />
    <path d="M-700 296H60M330 296H900" className="stroke-line" strokeWidth="6" />
    <path d="M332 30V300M20 30V330" className="stroke-tar" strokeWidth="5" fill="none" />
    <path d="M352 238H396M-46 238H-4" className="stroke-tar" strokeWidth="11" strokeLinecap="round" />
  </>
)

const TRACTOR = (
  <>
    <path d="M-700 60H900V392H-700Z" className="fill-white stroke-tar" {...OUTLINE} />
    <path d="M-700 270H900V392H-700Z" className="fill-pink stroke-tar" {...OUTLINE} />
    <path d="M-60 90V240M-24 90V240M12 90V240" className="stroke-line" strokeWidth="10" strokeLinecap="round" />
    <path d="M18 400Q26 236 195 236Q364 236 372 400H342Q334 266 195 266Q56 266 48 400Z" className="fill-pink stroke-tar" {...OUTLINE} />
  </>
)

const TUK_TUK = (
  <>
    <path d={`M-700 20H900${ARCHED}`} className="fill-pink stroke-tar" {...OUTLINE} />
    <path d="M-700 20H900V214H-700Z" className="fill-rim stroke-tar" {...OUTLINE} />
    <path d="M-20 150H410V214H-20Z" className="fill-lime stroke-tar" {...OUTLINE} />
    <path d="M-700 268H78M312 268H900" className="stroke-white" strokeWidth="12" />
    <path d="M-10 20V214M352 20V214" className="stroke-white" strokeWidth="12" />
  </>
)

const HEARSE = (
  <>
    <path d={`M-700 20H900${ARCHED}`} className="fill-tar stroke-tar" {...OUTLINE} />
    <path d="M-700 40H900V246H-700Z" className="fill-line" />
    <path d="M-700 206H900V246H-700Z" className="fill-spoke" />
    {[-30, 44, 118, 192, 266, 340, 414].map((x, index) => (
      <g key={x} className={index % 3 === 1 ? 'fill-white' : 'fill-pink'}>
        <circle cx={x} cy="190" r="22" />
        <circle cx={x + 34} cy="202" r="16" />
      </g>
    ))}
    <path d="M-700 286H900" className="stroke-line" strokeWidth="6" />
  </>
)

export const CLOSE_UPS: Record<CarId, ReactNode> = { 'racer': RACER, 'van': VAN, 'tractor': TRACTOR, 'tuk-tuk': TUK_TUK, 'hearse': HEARSE }
