import type { Beach, Scoop } from '@ld/high-tide-core'
import { startTide, stepTide } from '@ld/high-tide-core'
import { useMemo } from 'react'
import { cropToCastle, fitBeach } from '@/lib/drawing/view'
import { useSize } from '@/lib/use-size'
import { BeachCanvas } from './BeachCanvas'

const NOTHING_DUG: readonly Scoop[] = []

interface BeachPictureProps {
  beach: Beach
  scoops?: readonly Scoop[]
  /** Which go it was, for its castle. */
  goes?: number
  steps?: number
  className?: string
  /** Show the part round the castle, bigger, when a panel covers this many pixels of the bottom. Otherwise the whole beach. */
  covered?: number
}

/** A beach standing still at one moment of its tide, filling the box it is in. Only for looking at. */
export function BeachPicture({ beach, scoops = NOTHING_DUG, goes = 0, steps = 0, className = '', covered }: BeachPictureProps) {
  const [boxRef, { width, height }] = useSize<HTMLDivElement>()
  const tide = useMemo(() => {
    const moment = startTide(beach, scoops)
    while (moment.step < steps && !moment.isOver)
      stepTide(moment)
    return moment
  }, [beach, scoops, steps])
  const castleBottom = Math.max(...[beach.castle, beach.otherCastle].map(castle => castle ? castle.y + castle.r : 0))
  const view = useMemo(() => {
    if (width === 0 || height === 0)
      return undefined
    return covered === undefined ? fitBeach({ width, height, title: 0, panel: 0 }) : cropToCastle({ width, height, castleBottom, covered })
  }, [width, height, castleBottom, covered])
  return (
    <div ref={boxRef} className={`overflow-hidden ${className}`} data-light={beach.isNight ? 'night' : undefined}>
      <div className="relative h-full w-full">{view ? <BeachCanvas beach={beach} view={view} goes={goes} getTide={() => tide} /> : null}</div>
    </div>
  )
}
