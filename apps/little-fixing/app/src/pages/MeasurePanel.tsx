import type { PointerEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import type { Saying } from '@/features/measuring/words'
import { find, measure, measured, nextToSettle, village } from '@ld/little-fixing-core'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { openBench } from '@/features/bench/open'
import { benchFor, mostPast, readingAt, SNAP } from '@/features/measuring/bench'
import { BenchPicture } from '@/features/measuring/BenchPicture'
import { Slider } from '@/features/measuring/Slider'
import { thingFor } from '@/features/measuring/things'
import { useSlide } from '@/features/measuring/use-slide'
import { labelFor, reading, sayingFor, titleFor } from '@/features/measuring/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { pixelFor, useBox } from '@/lib/use-box'
import { useCalm } from '@/lib/use-calm'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
/** Seconds to look at the last size you wrote down before the page goes. */
const LAST_LOOK = 0.9
const SAYINGS: Saying[] = ['start', 'touching', 'guess', 'over', 'done']

/**
 * Slide the callipers until both jaws touch, and write the size down, for each size of the part. They can go too far, and
 * they snap to the right place with a bleep when they are near it. There is no wrong answer: anywhere else there is
 * nothing to write. A part that has to fit something asks how much room to leave straight after, on a page like this one.
 */
export function MeasurePanel({ page: { part: id }, shown: { save }, style, play }: PageProps<'measure'>) {
  const { sizes } = find(village, id)
  const sayingId = useId()
  const picture = useRef<HTMLDivElement>(null)
  const slider = useRef<HTMLInputElement>(null)
  const isCalm = useCalm()

  /** How many are written down. They are measured one after another. */
  const [count, setCount] = useState(0)
  /** Where the jaws were when you tried to write down a guess. It is only one until they move. */
  const [guess, setGuess] = useState<number | null>(null)
  const isDone = count === sizes.length
  const size = sizes[Math.min(count, sizes.length - 1)]!

  const box = useBox(picture, ORDINARY)
  const pixel = pixelFor(box.width, box.height)
  const thing = useMemo(() => thingFor(id, size), [id, size])
  const bench = useMemo(
    () => benchFor(Math.ceil(box.width / pixel), Math.ceil(box.height / pixel), thing, size.mm),
    [box, pixel, thing, size],
  )
  const { how } = bench
  const least = mostPast(bench)
  const { gap, isTouching, slideTo, reset, handlers } = useSlide({
    travel: bench.open * pixel,
    snap: SNAP / Math.abs(bench.open),
    least,
    isCalm,
    onTouch() {
      haptics.tick('light')
      sound.play('spot-on')
    },
  })
  const next = nextToSettle(village, save, id, 'measuring')
  const finish = () => next ? openBench(play, { kind: 'bench', part: id, skill: next }) : play.act(before => measured(before, id))
  const latest = useRef(finish)
  useEffect(() => {
    latest.current = finish
  })
  useEffect(() => {
    if (!isDone)
      return
    const timer = setTimeout(() => latest.current(), LAST_LOOK * 1000)
    return () => clearTimeout(timer)
  }, [isDone])

  function writeDown() {
    if (isDone)
      return finish()
    if (!isTouching)
      return setGuess(gap)
    setCount(count + 1)
    setGuess(null)
    if (count + 1 < sizes.length) {
      reset()
      slider.current?.focus({ preventScroll: true })
    }
    else {
      // Kept at once, so closing the page while it is still up loses nothing.
      play.act(before => ({ save: measure(before, id), says: [] }), true)
    }
  }

  function gapUnder(event: PointerEvent<HTMLElement>) {
    const across = (event.clientX - event.currentTarget.getBoundingClientRect().left) / pixel
    return (across - bench.left - bench.span) / bench.open
  }

  const saying: Saying = isDone ? 'done' : isTouching ? 'touching' : gap < 0 ? 'over' : guess === gap ? 'guess' : 'start'
  const longest = useMemo(() => longestSaying(id, sizes), [id, sizes])
  const isReady = isDone || isTouching
  const tool = how === 'tape' ? 'Tape measure' : 'Callipers'
  return (
    <MatPage
      title={titleFor(id)}
      picture={<BenchPicture ref={picture} bench={bench} pixel={pixel} thing={thing} size={size} gap={gap} label={`${tool} on ${size.name}`} handlers={handlers(gapUnder)} />}
      saying={sayingFor(saying, size, how, count === 0)}
      longest={longest}
      sayingId={sayingId}
      style={style}
      isCalm={isCalm}
      onClose={play.closePage}
      foot={(
        <>
          <button type="button" className={`btn btn-outline px-3 ${isDone ? 'invisible' : ''}`} onClick={play.closePage}>Not now</button>
          {/* A new one for each size, so the second half of a double tap is not taken for a guess at the next. */}
          <button key={isDone ? sizes.length - 1 : count} type="button" className={`btn flex-1 px-1 ${isReady ? 'btn-primary lf-ready' : 'lf-not-yet'}`} aria-disabled={!isReady} onClick={writeDown}>
            {isDone ? 'Done' : 'Write it down'}
          </button>
        </>
      )}
    >
      <Slider
        ref={slider}
        label={tool}
        describedBy={sayingId}
        gap={gap}
        least={least}
        isOpenOnTheRight={how === 'outside'}
        spoken={`${reading(readingAt(bench, size.mm, gap), how)} millimetres`}
        onSlide={slideTo}
      />
      <ul className="lf-sizes" aria-label="Sizes">
        {sizes.map(({ name, mm }, index) => (
          <li key={name} aria-current={index === count ? 'step' : undefined}>
            <span className="block text-sm leading-tight">{labelFor({ name, mm })}</span>
            <span className={`lf-size leading-none ${sizes.length > 2 ? 'text-2xl' : 'text-3xl'}`} data-widest={`${mm} mm`}>
              {index < count
                ? <span className="ld-pop origin-left">{`${mm} mm`}</span>
                : (
                    <span>
                      <span aria-hidden="true">?</span>
                      <span className="sr-only">not written down yet</span>
                    </span>
                  )}
            </span>
          </li>
        ))}
      </ul>
    </MatPage>
  )
}

function longestSaying(part: string, sizes: ReturnType<typeof find>['sizes']): string {
  const all = sizes.flatMap((size, index) => SAYINGS.map(saying => sayingFor(saying, size, thingFor(part, size).how, index === 0)))
  return all.reduce((longest, words) => words.length > longest.length ? words : longest)
}
