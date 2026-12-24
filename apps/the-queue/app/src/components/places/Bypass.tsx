import type { CSSProperties } from 'react'
import { Door } from '@/components/Person'

/** Behind the first row: the houses, and how far their windows go. */
const HOUSES = [
  { x: 0, top: 70, width: 60, windows: [9, 28] },
  { x: 66, top: 48, width: 46, windows: [9] },
  { x: 118, top: 82, width: 76, windows: [9, 28, 47] },
  { x: 200, top: 56, width: 52, windows: [9, 28] },
  { x: 258, top: 74, width: 70, windows: [9, 28, 47] },
  { x: 334, top: 50, width: 60, windows: [9, 28] },
]
const CARS = [
  { x: 22, y: -124, width: 32, colour: 'fill-door', seconds: 19 },
  { x: 250, y: -124, width: 32, colour: 'fill-brolly', seconds: 19 },
  { x: 130, y: -105, width: 56, colour: 'fill-white', seconds: -31 },
  { x: 336, y: -105, width: 32, colour: 'fill-bobble', seconds: -31 },
]

/** The road, with its sign. Once the queue has folded back past it, it's behind the numbers, so it goes. */
function Road({ isPast }: { isPast: boolean }) {
  return (
    <g className={`transition-opacity duration-700 ${isPast ? 'opacity-0' : ''}`}>
      <path d="M-400 -127H790M-400 -88H790" className="stroke-ink" strokeWidth="4" />
      <path d="M-400 -107.5H790" className="stroke-ink" strokeWidth="3" strokeDasharray="17 15" />
      {CARS.map(({ x, y, width, colour, seconds }) => (
        <g key={x} className="drives" style={{ '--from': seconds > 0 ? '-450px' : '450px', '--to': seconds > 0 ? '450px' : '-450px', 'animationDuration': `${Math.abs(seconds)}s`, 'animationDelay': `${-Math.abs(seconds) / 2}s` } as CSSProperties}>
          <rect x={x} y={y} width={width} height="14" rx="4" className={colour} />
        </g>
      ))}
      <path d="M284 -140V-127M349 -140V-127" className="stroke-ink" strokeWidth="5" />
      <rect x="256" y="-185" width="121" height="46" rx="5" className="fill-brolly" />
      <text x="316" y="-156" textAnchor="middle" className="fill-white text-[1.125rem] font-extrabold">Queue</text>
    </g>
  )
}

/** The road, and the town in front of it. This is the last you see of the door for a while. */
export function Bypass({ rows }: { rows: number }) {
  return (
    <>
      <Road isPast={rows > 3} />
      {HOUSES.map(({ x, top, width, windows }, index) => (
        <g key={x}>
          <path d={`M${x} ${-top}H${x + width}V0H${x}Z`} className={index % 2 === 0 ? 'fill-brick' : 'fill-brick-2'} />
          {windows.map(at => <path key={at} d={`M${x + at} ${12 - top}h10v13h-10z${top > 56 ? `M${x + at} ${36 - top}h10v13h-10z` : ''}`} className="fill-window" />)}
        </g>
      ))}
      <Door x={26} scale={0.5} />
    </>
  )
}
