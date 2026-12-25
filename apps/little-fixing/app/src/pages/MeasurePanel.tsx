import type { CSSProperties, PointerEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import type { Saying } from '@/features/measuring/words'
import { find, measure, measured, village } from '@ld/little-fixing-core'
import { useDialogFocus } from '@ld/react-utils'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { benchFor, pixelFor, readingAt } from '@/features/measuring/bench'
import { BenchPicture } from '@/features/measuring/BenchPicture'
import { Slider } from '@/features/measuring/Slider'
import { thingFor } from '@/features/measuring/things'
import { useBox } from '@/features/measuring/use-box'
import { useSlide } from '@/features/measuring/use-slide'
import { labelFor, reading, sayingFor, titleFor } from '@/features/measuring/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
/** Seconds to look at the last size you wrote down before the page goes. */
const LAST_LOOK = 0.9
const SAYINGS: Saying[] = ['start', 'touching', 'guess', 'done']

const points = (room: string | number = 0) => typeof room === 'number' ? `${room}px` : room

/**
 * Slide the callipers until both jaws touch, and write the size down, for each size of the part. There is no wrong
 * answer: the jaws stop when they touch, and until then there is nothing to write.
 */
export function MeasurePanel({ page: { part: id }, style, play }: PageProps<'measure'>) {
  const { sizes } = find(village, id)
  const titleId = useId()
  const sayingId = useId()
  const dialog = useRef<HTMLElement>(null)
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
  const { gap, isTouching, slideTo, reset, handlers } = useSlide({
    travel: bench.open * pixel,
    isCalm,
    onTouch() {
      haptics.tick('light')
      sound.play('callipers')
    },
  })
  useDialogFocus(true, dialog, play.closePage)

  const finish = () => play.act(before => measured(before, id))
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

  const saying: Saying = isDone ? 'done' : isTouching ? 'touching' : guess === gap ? 'guess' : 'start'
  const longest = useMemo(() => longestSaying(id, sizes), [id, sizes])
  const isReady = isDone || isTouching
  const tool = how === 'tape' ? 'Tape measure' : 'Callipers'
  return (
    <section
      ref={dialog}
      role="dialog"
      aria-labelledby={titleId}
      tabIndex={-1}
      data-calm={isCalm || undefined}
      className="lf-page lf-measure absolute z-30 overflow-hidden rounded-box bg-base-100 outline-none"
      style={style}
    >
      <div className="lf-halves" style={{ '--lf-left': points(style.paddingLeft), '--lf-bottom': points(style.paddingBottom) } as CSSProperties}>
        <div className="lf-mat">
          <BenchPicture ref={picture} bench={bench} pixel={pixel} thing={thing} size={size} gap={gap} label={`${tool} on ${size.name}`} handlers={handlers(gapUnder)} />
        </div>
        <div className="lf-choices flex min-h-0 min-w-0 flex-col">
          <div className="lf-more min-h-0 overflow-y-auto overscroll-contain">
            <h1 id={titleId} className="text-3xl leading-none">{titleFor(id)}</h1>
            {/* As much room as the longest thing it will ever say, so the picture never changes size. */}
            <div className="grid items-center text-lg [&>*]:[grid-area:1/1]">
              <p className="invisible" aria-hidden="true">{longest}</p>
              <p id={sayingId} role="status">{sayingFor(saying, size, how, count === 0)}</p>
            </div>
            <Slider
              ref={slider}
              label={tool}
              describedBy={sayingId}
              gap={gap}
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
          </div>
          <div className="lf-foot mt-auto flex gap-2">
            <button type="button" className={`btn btn-outline px-3 ${isDone ? 'invisible' : ''}`} onClick={play.closePage}>Not now</button>
            {/* A new one for each size, so the second half of a double tap is not taken for a guess at the next. */}
            <button key={isDone ? sizes.length - 1 : count} type="button" className={`btn flex-1 px-1 ${isReady ? 'btn-primary lf-ready' : 'lf-not-yet'}`} aria-disabled={!isReady} onClick={writeDown}>
              {isDone ? 'Done' : 'Write it down'}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}

function longestSaying(part: string, sizes: ReturnType<typeof find>['sizes']): string {
  const all = sizes.flatMap((size, index) => SAYINGS.map(saying => sayingFor(saying, size, thingFor(part, size).how, index === 0)))
  return all.reduce((longest, words) => words.length > longest.length ? words : longest)
}
