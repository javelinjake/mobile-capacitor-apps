import { NUMBERS } from '@ld/half-time-core'
import { useSize } from '@/lib/use-size'
import { hertzPath, hertzY } from './scale'

/** Frequency through a finished day, with the green band behind it and the line where towns go dark. */
export function HertzChart({ hertz, label, className }: { hertz: readonly number[], label: string, className: string }) {
  const [frame, { width, height }] = useSize<HTMLDivElement>()
  const top = hertzY(NUMBERS.PERFECT + NUMBERS.STEADY_WITHIN, height)
  const bottom = hertzY(NUMBERS.PERFECT - NUMBERS.STEADY_WITHIN, height)
  return (
    <div ref={frame} className={`overflow-hidden rounded-[0.625rem] bg-paper ${className}`}>
      {width > 0
        ? (
            <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} role="img" aria-label={label} className="block">
              <rect y={top} width={width} height={bottom - top} className="fill-steady-band" />
              <path d={`M0 ${hertzY(NUMBERS.BLACKOUT_BELOW, height)}H${width}`} className="stroke-alarm" strokeWidth="3" strokeDasharray="7 6" />
              <path d={hertzPath(hertz, { width, height })} className="fill-none stroke-night" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )
        : null}
    </div>
  )
}
