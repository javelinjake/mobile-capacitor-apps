import type { Point } from '@ld/one-lap-core'
import type { ReactNode } from 'react'
import { useMemo } from 'react'
import { mapLines } from '@/lib/track-map'

interface TrackMapProps {
  points: readonly Point[]
  /** The box it is drawn in. On the page it takes whatever room `className` gives it. */
  width: number
  height: number
  /** How wide the road is, white edges and all. */
  road?: number
  /** Room left around it, for anything drawn outside the road. */
  gap?: number
  /** Greyed, for one nobody here has driven. */
  isQuiet?: boolean
  /** Empty for one that has its name beside it. */
  label?: string
  className?: string
  /** Anything to draw on top, given a way to find places on the map. */
  children?: (lines: ReturnType<typeof mapLines>) => ReactNode
}

/** A track seen from above, drawn from the same points the car drives on. */
export function TrackMap({ points, width, height, road = 18, gap, isQuiet = false, label = 'Track map', className = '', children }: TrackMapProps) {
  const lines = useMemo(() => mapLines(points, width, height, road, gap), [points, width, height, road, gap])
  return (
    <svg viewBox={`0 0 ${width} ${height}`} {...(label ? { 'role': 'img', 'aria-label': label } : { 'aria-hidden': true })} className={`block ${className}`}>
      <path d={lines.road} fill="none" strokeLinejoin="round" strokeWidth={road} className={isQuiet ? 'stroke-quiet' : 'stroke-paper'} />
      <path d={lines.road} fill="none" strokeLinejoin="round" strokeWidth={road - 4} className="stroke-tarmac" />
      <path d={lines.start} strokeWidth={Math.max(3, road * 0.27)} className="stroke-you" />
      {children?.(lines)}
    </svg>
  )
}
