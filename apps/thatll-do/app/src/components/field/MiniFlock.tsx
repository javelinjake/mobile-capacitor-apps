import { EWE, LAMB, RAM } from '@ld/thatll-do-core'
import { SheepMark } from './animals'

const FEW: [kind: number, x: number, y: number, angle: number][] = [
  [EWE, 28, 28, 14],
  [EWE, 58, 20, 0],
  [EWE, 90, 32, 6],
  [EWE, 120, 24, -8],
  [LAMB, 48, 54, 12],
  [EWE, 76, 60, -6],
  [RAM, 112, 60, 0],
]

/** The little picture beside the count on Home. */
export function MiniFlock({ className = '' }: { className?: string }) {
  return (
    <svg viewBox="0 0 150 84" aria-hidden="true" className={`rounded-[1.25rem] bg-grass ${className}`}>
      {FEW.map(([kind, x, y, angle]) => <SheepMark key={`${x}`} kind={kind} x={x} y={y} angle={angle} size={1.1} />)}
    </svg>
  )
}

/** The ones that have just been born. */
export function Lambs({ count, className = '' }: { count: number, className?: string }) {
  const places: [number, number, number][] = [[14, 16, 8], [34, 22, -14], [50, 14, 4], [46, 36, 12], [22, 38, -6]]
  return (
    <svg viewBox="0 0 64 52" aria-hidden="true" className={className}>
      {places.slice(0, Math.min(count, places.length)).map(([x, y, angle]) => <SheepMark key={`${x}`} kind={LAMB} x={x} y={y} angle={angle} size={1.15} />)}
    </svg>
  )
}

/** Out all night, under a moon. Up to five of them: it is a picture, and the words have the number. */
export function LeftOut({ strays, className = '' }: { strays: number, className?: string }) {
  const places: [kind: number, x: number, y: number, angle: number][] = [[EWE, 98, 82, 24], [EWE, 132, 88, 168], [LAMB, 214, 84, 82], [EWE, 268, 100, 8], [LAMB, 52, 100, -20]]
  return (
    <div aria-hidden="true" className={`relative overflow-hidden rounded-[1.375rem] bg-night ${className}`}>
      <span className="absolute right-[12%] top-[14%] h-[1.875rem] w-[1.875rem] rounded-full bg-moon" />
      <svg viewBox="0 0 354 128" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full">
        <path d="M0 90Q80 70 177 88T354 78V128H0Z" className="fill-night-hill" />
        {places.slice(0, strays).map(([kind, x, y, angle]) => <SheepMark key={`${x}`} kind={kind} x={x} y={y} angle={angle} size={1.9} shadow="none" />)}
      </svg>
    </div>
  )
}
