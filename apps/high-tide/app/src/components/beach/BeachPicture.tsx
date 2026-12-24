import type { Beach, Scoop } from '@ld/high-tide-core'
import { startTide, stepTide } from '@ld/high-tide-core'
import { useMemo } from 'react'
import { fitBeach } from '@/lib/drawing/view'
import { useSize } from '@/lib/use-size'
import { BeachCanvas } from './BeachCanvas'

const NOTHING_DUG: readonly Scoop[] = []

/** A beach standing still at one moment of its tide, filling the box it is in. Only for looking at. */
export function BeachPicture({ beach, scoops = NOTHING_DUG, steps = 0, className = '' }: { beach: Beach, scoops?: readonly Scoop[], steps?: number, className?: string }) {
  const [boxRef, { width, height }] = useSize<HTMLDivElement>()
  const tide = useMemo(() => {
    const moment = startTide(beach, scoops)
    while (moment.step < steps && !moment.isOver)
      stepTide(moment)
    return moment
  }, [beach, scoops, steps])
  const view = useMemo(() => width > 0 && height > 0 ? fitBeach({ width, height, title: 0, panel: 0 }) : undefined, [width, height])
  return (
    <div ref={boxRef} className={`overflow-hidden ${className}`} data-light={beach.isNight ? 'night' : undefined}>
      <div className="relative h-full w-full">{view ? <BeachCanvas beach={beach} view={view} getTide={() => tide} /> : null}</div>
    </div>
  )
}
