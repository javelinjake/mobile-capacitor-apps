import type { PointerEvent } from 'react'
import { TWO_POINT_TWO } from '@ld/two-point-two-core'
import { useMemo, useState } from 'react'
import { count, timeWords } from '@/lib/words'
import { CHART, nearestDot, plotTimes } from './chart'

const { width, height, left, right } = CHART
const words = (time: number | null) => time === null ? 'Wheel fell off' : timeWords(time)

/**
 * The last few goes as one line going down towards 2.2, with a cross for a lost wheel. A finger on it says what each one
 * was, and the arrow keys do the same. The best ever is the only purple dot.
 */
export function TimesChart({ times, best }: { times: readonly (number | null)[], best?: number }) {
  const [picked, setPicked] = useState<number>()
  const { dots, runs, targetY } = useMemo(() => plotTimes(times, TWO_POINT_TWO), [times])
  const last = dots.length - 1
  const index = picked === undefined ? undefined : Math.min(picked, last)
  const finished = times.filter(time => time !== null)

  function pick(event: PointerEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    setPicked(nearestDot(dots, (event.clientX - box.left) / box.width))
  }

  return (
    <figure className="rounded-box bg-white px-3.5 pb-2.5 pt-3.5">
      <figcaption className="flex min-h-6 items-baseline justify-between gap-2 text-base font-semibold leading-tight">
        <span>{times.length === 1 ? 'Your one go so far.' : `Your last ${times.length} goes. Lower is quicker.`}</span>
        {index === undefined ? null : <span className="shrink-0 font-big font-bold">{words(dots[index]!.time)}</span>}
      </figcaption>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Your last ${count(times.length, 'go', 'goes')}`}
        aria-valuemin={1}
        aria-valuemax={times.length}
        aria-valuenow={(index ?? last) + 1}
        aria-valuetext={`Go ${(index ?? last) + 1} of ${times.length}: ${words(dots[index ?? last]!.time)}`}
        className="touch-pan-y"
        onPointerDown={pick}
        onPointerMove={pick}
        onPointerLeave={() => setPicked(undefined)}
        onKeyDown={(event) => {
          const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key]
          if (step)
            setPicked(Math.min(last, Math.max(0, (index ?? last) + step)))
        }}
        onBlur={() => setPicked(undefined)}
      >
        <svg viewBox={`0 0 ${width} ${height}`} className="block w-full" aria-hidden="true">
          <path d={`M${left - 6} ${targetY}H${right + 13}`} className="stroke-pink" strokeWidth="3" strokeDasharray="7 6" />
          <text x={left} y={targetY + 18} className="fill-tar text-[15px] font-semibold">2.2 seconds</text>
          {runs.map(run => <polyline key={run} points={run} fill="none" className="stroke-tar" strokeWidth="4" strokeLinejoin="round" strokeLinecap="round" />)}
          {dots.map(({ x, y, time, isAlone }, at) => {
            if (y === undefined)
              return <path key={x} d={`M${x - 5} 15l10 10M${x + 5} 15l-10 10`} className="stroke-worn" strokeWidth="3.5" strokeLinecap="round" />
            const isBest = time === best
            const isBig = isBest || at === last || at === index
            return isBig || isAlone ? <circle key={x} cx={x} cy={y} r={isBig ? 8 : 5} className={`stroke-white ${isBest ? 'fill-best' : 'fill-tar'}`} strokeWidth="2" /> : null
          })}
          {index === undefined ? null : <path d={`M${dots[index]!.x} 8V${height - 14}`} className="stroke-worn" strokeWidth="1.5" />}
          {index === undefined && finished.length > 1 && dots[0]!.y !== undefined
            ? <text x={dots[0]!.x + 8} y={dots[0]!.y! - 11} className="fill-tar font-big text-[17px] font-bold">{timeWords(dots[0]!.time!)}</text>
            : null}
        </svg>
      </div>
    </figure>
  )
}
