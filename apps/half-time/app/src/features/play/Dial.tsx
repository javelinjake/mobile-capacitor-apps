import type { Band } from '@ld/half-time-core'
import { bandOf } from '@ld/half-time-core'
import { memo } from 'react'
import { oneDecimal } from '@/lib/words'
import { BAND_NAMES } from './play-words'

const PIVOT = { x: 195, y: 130 }
const DEGREES_A_HERTZ = 60
/** The needle stops here, however bad it gets. */
const SHOWS = { least: 48.5, most: 51.5 }

const PILL: Record<Band, string> = {
  steady: 'bg-steady text-steady-ink',
  drifting: 'bg-drifting text-night',
  low: 'bg-too-far text-white',
  high: 'bg-too-far text-white',
}

/** The bands, their edges, and the line where towns start to go dark. */
const Face = memo(() => (
  <>
    <g className="fill-none" strokeWidth="20">
      <path d="M111 128.7A84 84 0 0 1 151.9 57.9" className="stroke-alarm" />
      <path d="M154.1 56.6A84 84 0 0 1 176.2 48.1" className="stroke-drifting" />
      <path d="M178.8 47.6A84 84 0 0 1 211.2 47.6" className="stroke-steady" strokeWidth="28" />
      <path d="M213.8 48.1A84 84 0 0 1 235.9 56.6" className="stroke-drifting" />
      <path d="M238.1 57.9A84 84 0 0 1 279 128.7" className="stroke-alarm" />
    </g>
    <g textAnchor="middle" fontSize="13" fontWeight="600" className="fill-night">
      <text x="144.6" y="117.6">48.8</text>
      <text x="139.5" y="37.9">49.5</text>
      <text x="195" y="23">50</text>
      <text x="250.5" y="37.9">50.5</text>
    </g>
    <path d="M127.5 108.1L101.8 99.7" className="stroke-night" strokeWidth="4" />
  </>
))

function Needle({ hertz }: { hertz: number }) {
  const shown = Math.min(SHOWS.most, Math.max(SHOWS.least, hertz))
  return (
    <>
      <path
        d="M189 130L195 54L201 130Z"
        className="gliding fill-night"
        style={{ transform: `rotate(${(shown - 50) * DEGREES_A_HERTZ}deg)`, transformOrigin: `${PIVOT.x}px ${PIVOT.y}px`, transformBox: 'view-box' }}
      />
      <circle cx={PIVOT.x} cy={PIVOT.y} r="10" className="fill-night" />
    </>
  )
}

/** The one number that matters, three ways: a needle, a figure and a word. `className` says how tall it is. */
export function Dial({ hertz, className }: { hertz: number, className: string }) {
  const band = bandOf(hertz)
  return (
    <div className={`relative mx-auto w-full max-w-[27rem] sm:max-w-[34rem] wide:max-w-none ${className}`}>
      <svg viewBox="95 0 200 150" role="img" aria-label={`Frequency ${oneDecimal(hertz)} hertz, ${BAND_NAMES[band].toLowerCase()}`} className="mx-auto block h-full max-w-full wide:translate-x-5">
        <Face />
        <Needle hertz={hertz} />
      </svg>
      {/* The picture above already says both of these. */}
      <div aria-hidden="true" className="absolute bottom-2.5 left-[1.125rem] leading-none wide:bottom-3 wide:left-5">
        <p className="text-[1.6875rem] font-extrabold sm:text-[2.25rem] wide:text-[1.9375rem]">{oneDecimal(hertz)}</p>
        <p className="mt-[3px] text-[0.9375rem] font-medium wide:text-base">hertz</p>
      </div>
      <p aria-hidden="true" className={`absolute bottom-5 right-3.5 flex h-[2.125rem] w-[5.25rem] items-center justify-center whitespace-nowrap rounded-full text-[0.9375rem] font-bold wide:bottom-3 wide:h-9 wide:w-[5.625rem] wide:text-base ${PILL[band]}`}>
        {BAND_NAMES[band]}
      </p>
    </div>
  )
}
