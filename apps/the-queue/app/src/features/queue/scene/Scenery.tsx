import type { ComponentType } from 'react'
import type { Layout } from './layout'
import { memo } from 'react'
import { Bypass } from '@/components/places/Bypass'
import { Channel } from '@/components/places/Channel'
import { Coast } from '@/components/places/Coast'
import { HighStreet } from '@/components/places/HighStreet'
import { World } from '@/components/World'
import { EdgeOfTheSea } from './places/EdgeOfTheSea'
import { OutsideTheDoor } from './places/OutsideTheDoor'
import { RoundTheCorner } from './places/RoundTheCorner'

/** All the way round there are no rows, so the world has the middle of the picture to itself. */
const WORLD = 'translate(195 226) scale(1.42)'

/** In order. Each is drawn with 0 at the feet of the first row, going up. */
const PLACES: ComponentType<{ rows: number }>[] = [OutsideTheDoor, RoundTheCorner, HighStreet, Bypass, Coast, Channel].map(place => memo(place))
const Sea = memo(EdgeOfTheSea)

/** What's behind the queue. It's placed from the feet of the first row, so it moves back as the queue folds. */
export function Scenery({ place, layout, isByTheSea }: { place: number, layout: Layout, isByTheSea: boolean }) {
  const first = layout.rows[0]
  const Place = PLACES[place]
  if (!Place || !first)
    return <g transform={WORLD}><World /></g>
  return (
    <g className="row-moves" style={{ transform: `translateY(${first.y}px)` }}>
      {isByTheSea ? <Sea /> : <Place rows={layout.rows.length} />}
    </g>
  )
}
