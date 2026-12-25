import type { HTMLAttributes, Ref } from 'react'
import type { Bench } from './bench'
import type { Size, Thing } from './things'
import { useLayoutEffect, useMemo, useRef } from 'react'
import { paintBench } from './art/paint-bench'
import { BEAM, GLASS, housingAt, jawAt, readingAt } from './bench'
import { reading } from './words'

/** Three short lines, as when two things knock together. */
const FAN = [[8, 0, 1, 4], [2, 2, 1, 1], [3, 3, 1, 1], [4, 4, 1, 1], [5, 5, 1, 1], [14, 2, 1, 1], [13, 3, 1, 1], [12, 4, 1, 1], [11, 5, 1, 1]] as const
const FAN_SIZE = { width: 17, height: 6 }

/** The thing on its green mat, with the callipers or the tape on it. All of it is for a thumb. */
export function BenchPicture({ ref, bench, pixel, thing, size, gap, label, handlers }: {
  /** The part of the page it fills. */
  ref: Ref<HTMLDivElement>
  bench: Bench
  /** Points to one art pixel. */
  pixel: number
  thing: Thing
  size: Size
  gap: number
  label: string
  handlers: HTMLAttributes<HTMLElement>
}) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const paint = useMemo(() => paintBench(bench, thing.shape, size.mm), [bench, thing, size])
  const { width, height, left, span } = bench
  const isTouching = gap === 0

  useLayoutEffect(() => {
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    paint(brush, gap)
  }, [paint, gap])

  const points = (artPixels: number) => artPixels * pixel
  return (
    <div ref={ref} role="img" aria-label={label} data-testid="bench" data-hold className="relative size-full touch-none overflow-hidden" {...handlers}>
      <canvas key={size.name} ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: points(width), height: points(height) }} />
      <span
        aria-hidden="true"
        data-touching={isTouching || undefined}
        className="lf-reading"
        style={{
          transform: `translate(${points(jawAt(bench, gap) + GLASS.x)}px, ${points(housingAt(bench) + GLASS.y)}px)`,
          width: points(GLASS.width),
          height: points(GLASS.height),
          fontSize: points(GLASS.height + 1),
        }}
      >
        {reading(readingAt(bench, size.mm, gap), bench.how)}
      </span>
      {isTouching ? [left, left + span].map(x => <Fan key={x} pixel={pixel} x={x} bench={bench} />) : null}
    </div>
  )
}

function Fan({ pixel, x, bench: { how, line, above, below } }: { pixel: number, x: number, bench: Bench }) {
  const isUnder = how === 'outside'
  const { width, height } = FAN_SIZE
  const top = isUnder ? line + BEAM + below + 3 : line - above - height - 3
  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${width} ${height}`}
      shapeRendering="crispEdges"
      className={`lf-fan ${isUnder ? '-scale-y-100' : ''}`}
      style={{ left: (x - 8) * pixel, top: top * pixel, width: width * pixel, height: height * pixel }}
    >
      {FAN.map(([across, down, wide, high]) => <rect key={`${across} ${down}`} x={across} y={down} width={wide} height={high} />)}
    </svg>
  )
}
