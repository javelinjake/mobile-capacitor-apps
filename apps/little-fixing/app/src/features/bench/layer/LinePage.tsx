import type { SkillPageProps } from '../skill-page'
import type { Moment } from './paint-line'
import { LAYER, layerSkill } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { pixelFor, useBox } from '@/lib/use-box'
import { BenchLayout } from '../BenchLayout'
import { Others } from './Others'
import { createLinePainter } from './paint-line'
import { planLine } from './plan'
import { lineIn } from './plastic'
import { useHold } from './use-hold'
import { useLine } from './use-line'
import { lineSaying, LONGEST_LINE, titleFor } from './words'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 380 }

/**
 * The first line of plastic going down. Hold to lower the nozzle and let go to raise it, for about eight seconds. The phone
 * ticks when you press, and never while you hold.
 */
export function LinePage({ bench, onOther }: SkillPageProps & { onOther: () => void }) {
  const { start, isCalm, plastic } = bench
  const { id } = start.part
  const [begin] = useState(() => layerSkill.begin(start))
  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const good = useRef<HTMLDivElement>(null)

  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const paint = useMemo(() => createLinePainter(planLine(width, height), begin, lineIn(plastic)), [width, height, begin, plastic])

  const onMoment = useCallback((moment: Moment, soFar: number) => {
    const brush = canvas.current?.getContext('2d')
    if (brush) {
      brush.imageSmoothingEnabled = false
      paint(brush, moment)
    }
    good.current?.style.setProperty('--lf-good', `${soFar}%`)
    const { line } = moment.state
    sound.layLine(moment.result || line.length === 0 ? null : line.at(-1)! / LAYER.rightGap)
  }, [paint])
  useEffect(() => () => sound.layLine(null), [])

  const isUsual = useRef(false)
  const leave = () => isUsual.current ? bench.usualWay!() : bench.finish(result!)
  const { phase, result, hold, layItself } = useLine({
    begin,
    isCalm,
    onMoment,
    onOver(came) {
      sound.play(came === 'neat' ? 'neat' : came === 'lost' ? 'nest' : 'layer-down')
      if (came === 'neat')
        haptics.buzz('success')
    },
    onLeave: () => leave(),
  })
  const handlers = useHold((isHeld) => {
    if (isHeld && phase !== 'over')
      haptics.tick('light')
    hold(isHeld)
  })
  const isOver = phase === 'over'

  function theUsualWay() {
    // Nothing to watch when nothing is to move.
    if (isCalm)
      return bench.usualWay!()
    isUsual.current = true
    layItself()
  }

  return (
    <BenchLayout
      bench={{ ...bench, usualWay: bench.usualWay && theUsualWay }}
      title={titleFor(id)}
      picture={(
        <div ref={box} role="img" aria-label="The nozzle over the bed, and the line it leaves behind it" data-testid="layer" data-hold data-haptics="none" className="relative size-full touch-none overflow-hidden" {...handlers}>
          <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
        </div>
      )}
      saying={lineSaying(result ?? (phase === 'waiting' ? 'waiting' : 'laying'), begin)}
      longest={LONGEST_LINE}
      isBegun={phase !== 'waiting'}
      isOver={isOver}
      main={isOver
        ? <button key="on" type="button" className="btn btn-primary flex-1 px-1" onClick={leave}>Carry on</button>
        : <button key="hold" type="button" data-hold data-haptics="none" className="btn btn-primary lf-press flex-1 touch-none px-1" {...handlers}>Hold to go down</button>}
    >
      <div ref={good} className="lf-good" aria-hidden="true">
        <span className="lf-good-mark" style={{ left: `${LAYER.fineFrom}%` }}>it sticks</span>
        <span className="lf-good-mark" style={{ left: `${LAYER.neatFrom}%` }}>neat</span>
      </div>
      <Others bench={bench} other="Do the corners instead" onOther={onOther} isOver={isOver} />
    </BenchLayout>
  )
}
