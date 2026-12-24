import type { Day } from '@ld/half-time-core'
import type { ReactNode } from 'react'
import type { Size } from './scale'
import { memo, useMemo } from 'react'
import { useSize } from '@/lib/use-size'
import { Kettle } from '../pictures/Kettle'
import { demandScale, forecastPath, madePath } from './scale'

/** What stays put all day: the hill, the dotted line along the top of it, and a kettle over each surge. */
const Forecast = memo(({ day, width, height }: { day: Day } & Size) => {
  const scale = demandScale(day, { width, height })
  const path = forecastPath(day, scale)
  return (
    <>
      <path d={`${path}L${width} ${height}L0 ${height}Z`} className="fill-hill" />
      <path d={path} className="fill-none stroke-forecast" strokeWidth="3" strokeDasharray="2 7" strokeLinecap="round" />
      {day.surges.map(surge => <Kettle key={surge.at} x={scale.x(surge.at + surge.rise)} y={15} scale={0.72} steam="stroke-white" />)}
    </>
  )
})

/** Only drawn again once a second, when there is a new point on it. */
const Made = memo(({ day, made, width, height }: { day: Day, made: readonly number[] } & Size) => (
  <path d={madePath(made, demandScale(day, { width, height }))} className="fill-none stroke-white" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
))

function Now({ day, second, making, width, height }: { day: Day, second: number, making: number } & Size) {
  const scale = useMemo(() => demandScale(day, { width, height }), [day, width, height])
  return (
    <g className="gliding" style={{ transform: `translateX(${scale.x(second)}px)` }}>
      <path d={`M0 0V${height}`} className="stroke-filament" strokeWidth="3" />
      <circle r="7" className="gliding fill-filament" style={{ transform: `translateY(${scale.y(making)}px)` }} />
    </g>
  )
}

/** The forecast for a day and, while it is being played, the power made so far. `className` says how tall it is. */
export function DemandChart({ day, label, className, now }: {
  day: Day
  label: string
  className: string
  now?: { second: number, making: number, made: readonly number[] }
}): ReactNode {
  const [frame, size] = useSize<HTMLDivElement>()
  return (
    <div ref={frame} className={className}>
      {size.width > 0
        ? (
            <svg viewBox={`0 0 ${size.width} ${size.height}`} width={size.width} height={size.height} role="img" aria-label={label} className="block overflow-visible">
              <Forecast day={day} {...size} />
              {now ? <Made day={day} made={now.made} {...size} /> : null}
              {now ? <Now day={day} second={now.second} making={now.making} {...size} /> : null}
            </svg>
          )
        : null}
    </div>
  )
}
