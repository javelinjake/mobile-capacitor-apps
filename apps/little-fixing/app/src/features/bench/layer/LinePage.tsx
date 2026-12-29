import type { LayerState, NozzleHeight } from '@ld/little-fixing-core'
import type { SkillPageProps } from '../skill-page'
import type { Came, Moment } from './paint-line'
import { heightOf, LAYER, layerSkill, mostlyOff } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { PictureCanvas } from '@/components/PictureCanvas'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { usePicture } from '@/lib/use-picture'
import { BenchLayout } from '../BenchLayout'
import { Others } from './Others'
import { createLinePainter } from './paint-line'
import { planLine } from './plan'
import { lineIn } from './plastic'
import { useHold } from './use-hold'
import { useLine } from './use-line'
import { lineSaying, LONGEST_LINE, TITLE } from './words'

/** Milliseconds it is too low, too high or right again before the page says so. Any sooner, and the words would flicker. */
const SAYS_SO_AFTER = 200

/** What to call out about the last little bit of the line. Null while it is on its way from one to another. */
function heightLately({ line }: LayerState): NozzleHeight | null {
  const [first = null, ...others] = line.slice(-SAYS_SO_AFTER / LAYER.step).map(heightOf)
  return others.every(height => height === first) ? first : null
}

/**
 * The first line of plastic going down. Hold to lower the nozzle and let go to raise it, for about eight seconds. The phone
 * ticks when you press, and never while you hold.
 */
export function LinePage({ bench, onOther }: SkillPageProps & { onOther: () => void }) {
  const { start, isCalm, plastic } = bench
  const [begin] = useState(() => layerSkill.begin(start))
  const picture = usePicture(380)
  const { width, height, brush } = picture
  const good = useRef<HTMLDivElement>(null)
  const paint = useMemo(() => createLinePainter(planLine(width, height), begin, lineIn(plastic)), [width, height, begin, plastic])

  /** What to call out: how it is going, and after a nest, which way it went wrong. */
  const [nozzleIs, setNozzleIs] = useState<NozzleHeight>('right')
  const onMoment = useCallback((moment: Moment, soFar: number) => {
    const on = brush()
    if (on)
      paint(on, moment)
    good.current?.style.setProperty('--lf-good', `${soFar}%`)
    const { line } = moment.state
    sound.layLine(moment.result || line.length === 0 ? null : line.at(-1)! / LAYER.rightGap)
    // Only a change draws the page again, so this can be asked of every frame.
    setNozzleIs(before => (moment.result === 'lost' ? mostlyOff(moment.state) : heightLately(moment.state)) ?? before)
  }, [brush, paint])
  useEffect(() => () => sound.layLine(null), [])

  const isUsual = useRef(false)
  const leave = (came: Came) => isUsual.current ? bench.usualWay!() : bench.finish(came)
  const { phase, result, hold, layItself } = useLine({
    begin,
    isCalm,
    onMoment,
    onOver(came) {
      sound.play(came === 'neat' ? 'neat' : came === 'lost' ? 'nest' : 'layer-down')
    },
    onLeave: leave,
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
      title={TITLE}
      picture={(
        <div ref={picture.box} role="img" aria-label="The nozzle over the bed, and the line it leaves behind it" data-testid="layer" data-hold data-haptics="none" className="relative size-full touch-none overflow-hidden" {...handlers}>
          <PictureCanvas picture={picture} />
        </div>
      )}
      saying={lineSaying(result ?? (phase === 'waiting' ? 'waiting' : 'laying'), nozzleIs, begin)}
      longest={LONGEST_LINE}
      isBegun={phase !== 'waiting'}
      isOver={isOver}
      main={isOver
        ? <button key="on" type="button" className="btn btn-primary flex-1 px-1" onClick={() => leave(result!)}>Carry on</button>
        : <button key="hold" type="button" data-hold data-haptics="none" className="btn btn-primary flex-1 touch-none px-1" {...handlers}>Hold to lower</button>}
    >
      <div ref={good} className="lf-good" aria-hidden="true">
        <span className="lf-good-mark" style={{ left: `${LAYER.fineFrom}%` }}>it sticks</span>
        <span className="lf-good-mark" style={{ left: `${LAYER.neatFrom}%` }}>neat</span>
      </div>
      <Others bench={bench} other="Corners instead" onOther={onOther} isOver={isOver} />
    </BenchLayout>
  )
}
