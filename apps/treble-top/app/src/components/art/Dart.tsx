import type { DartsId } from '@ld/treble-top-core'

/** The near flight, then the far one, which is in the shade. */
const FLIGHTS: Record<DartsId, readonly [string, string]> = {
  brass: ['fill-flight-brass', 'fill-flight-brass-far'],
  union: ['fill-flight-union', 'fill-flight-union-far'],
  feather: ['fill-flight-feather', 'fill-flight-feather-far'],
  disco: ['fill-flight-disco', 'fill-flight-disco-far'],
}

/** One dart, its point at 0 0 and its flights 118 below. For use inside a drawing. */
export function DartShape({ darts }: { darts: DartsId }) {
  const [near, far] = FLIGHTS[darts]
  return (
    <>
      <path d="M0 0V20" className="stroke-white" strokeWidth="4" />
      <rect x="-6" y="18" width="12" height="38" rx="4" className="fill-steel" />
      <path d="M-6 27H6M-6 35H6M-6 43H6" className="stroke-steel-line" strokeWidth="3" />
      <rect x="-3" y="54" width="6" height="24" className="fill-white" />
      <path d="M0 68L-20 88V118L0 104Z" className={near} />
      <path d="M0 68L20 88V118L0 104Z" className={far} />
    </>
  )
}

/** A dart on its own, for the cabinet. */
export function Dart({ darts, className = '' }: { darts: DartsId, className?: string }) {
  return (
    <svg viewBox="0 0 40 92" className={className} fill="none" aria-hidden="true">
      <g transform="translate(20 4) scale(.72)"><DartShape darts={darts} /></g>
    </svg>
  )
}

const MOST_PIPS = 10
const PIP_WIDTH = 13

/** The darts still to throw, as a row of little ones. Any more than ten are only in the words beside them. */
export function DartPips({ count }: { count: number }) {
  const shown = Math.min(MOST_PIPS, count)
  const width = MOST_PIPS * PIP_WIDTH
  return (
    <svg viewBox={`0 0 ${width} 40`} width={width} height="40" fill="none" aria-hidden="true">
      {Array.from({ length: shown }, (_, place) => (
        <g key={place} transform={`translate(${width - (place + 1) * PIP_WIDTH} 0)`}>
          <path d="M6 0V16" className="stroke-white" strokeWidth="3" />
          <path d="M1 22L6 14L11 22V38L6 32L1 38Z" className="fill-gold" />
        </g>
      ))}
    </svg>
  )
}
