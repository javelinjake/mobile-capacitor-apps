import type { TownPlace } from './geometry'
import type { LoadLevel, TownState } from './town-state'
import { memo } from 'react'
import { Kettle } from '../pictures/Kettle'
import { levelOf } from './town-state'

const FULL = 20
const LEVEL: Record<LoadLevel, string> = { fine: 'fill-steady', filling: 'fill-filling', straining: 'fill-alarm' }

/**
 * A town: a square that fills up as people use more, with a kettle beside it when there is one on. In the dark it is navy
 * with a cross, so it never depends on colour.
 */
export const TownMark = memo(({ place, load, isDark, hasKettleOn }: { place: TownPlace } & TownState) => {
  const { x, y, kettle } = place
  const height = Math.round(load * FULL * 10) / 10
  return (
    <>
      <rect x={x - 16} y={y - 16} width="32" height="32" rx="9" className="fill-white stroke-night" strokeWidth="5" />
      <rect x={x - 10} y={y + 10 - height} width={FULL} height={height} rx="4" className={LEVEL[levelOf(load)]} />
      <g className={`town-light ${isDark ? 'opacity-100' : 'opacity-0'}`} data-dark={isDark || undefined}>
        <rect x={x - 16} y={y - 16} width="32" height="32" rx="9" className="fill-night" />
        <path d={`M${x - 6} ${y - 6}l12 12M${x + 6} ${y - 6}l-12 12`} className="stroke-white" strokeWidth="4" strokeLinecap="round" />
      </g>
      {hasKettleOn ? <Kettle x={kettle.x} y={kettle.y} scale={0.9} steam="stroke-night" /> : null}
    </>
  )
})

export const TownName = memo(({ name, place }: { name: string, place: TownPlace }) => (
  <text x={place.name.x} y={place.name.y} textAnchor={place.name.anchor} fontSize="13" fontWeight="600" className="fill-night stroke-white" strokeWidth="4" paintOrder="stroke">{name}</text>
))
