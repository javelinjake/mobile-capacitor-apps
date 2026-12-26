import type { KeyboardEvent, MouseEvent, PointerEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import type { Frame } from '@/features/pier-games/duck/use-pond'
import { beginPond, fromTheHook, hookedOut, toldAfter, triesLeft, village } from '@ld/little-fixing-core'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { COMES_UP, createPondPainter } from '@/features/pier-games/duck/paint-pond'
import { onTheWater, planPond } from '@/features/pier-games/duck/plan'
import { usePond } from '@/features/pier-games/duck/use-pond'
import { PrizeList } from '@/features/pier-games/PrizeList'
import { useKeptPlace } from '@/features/pier-games/use-kept-place'
import { useLookFirst } from '@/features/pier-games/use-look-first'
import { LONGEST_POND, POND_TITLE, pondSaying } from '@/features/pier-games/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { pixelFor, useBox } from '@/lib/use-box'
import { useCalm } from '@/lib/use-calm'

/** The picture on an ordinary phone, until this one has been drawn. */
const ORDINARY = { width: 374, height: 420 }
/** Milliseconds for the hook to go most of the way from one duck to another. */
const GLIDE = 90

/**
 * Hook a duck. Lower the hook when a ring comes under it, or hold the water, choose any duck you like and take as long as
 * you want about it. The phone ticks when you press, and never by itself.
 */
export function HookADuckPanel({ shown: { save }, style, play }: PageProps<'pond'>) {
  const isCalm = useCalm()
  const [begin] = useState(() => beginPond(village, save, isCalm))
  const kinds = useMemo(() => new Set(begin.ducks.map(({ prize }) => prize.kind)), [begin])
  const left = triesLeft(village, save, 'hook-a-duck')

  const box = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const { width: wide, height: high } = useBox(box, ORDINARY)
  const pixel = pixelFor(wide, high)
  const [width, height] = [Math.ceil(wide / pixel), Math.ceil(high / pixel)]
  const plan = useMemo(() => planPond(width, height), [width, height])
  const paint = useMemo(() => createPondPainter(plan, begin), [plan, begin])

  const time = useRef(0)
  /** Where the hook is over: a share of once round, so it goes the way the water does. */
  const over = useRef({ share: 0 })
  const onFrame = useCallback(({ pond: now, ms, after }: Frame) => {
    const target = now.isHeld || now.caught !== null ? fromTheHook(now, now.caught ?? now.over) : 0
    const away = target - over.current.share
    over.current.share = isCalm || Math.abs(away) < 0.002 ? target : target - away * Math.exp(-ms / GLIDE)
    time.current = isCalm ? 0 : time.current + ms
    const brush = canvas.current?.getContext('2d')
    if (!brush)
      return
    brush.imageSmoothingEnabled = false
    paint(brush, { pond: now, time: time.current, over: onTheWater(plan, over.current.share), after, isCalm })
  }, [isCalm, paint, plan])

  const { pond, lower, hold, letGo, choose, getNow } = usePond(begin, {
    isCalm,
    onFrame,
    onComing: () => sound.play('duck-by'),
    onDip: () => sound.play('hook-dip'),
    onMissed: ({ ducks }) => play.act(before => hookedOut(village, before, { ducks, caught: null }), true),
    onCaught({ ducks, caught }) {
      sound.play('duck-squeak')
      // Kept at once, so closing the page while it is still coming up loses nothing.
      play.act(before => hookedOut(village, before, { ducks, caught }), true)
    },
  })
  const { caught, isHeld } = pond
  const isOver = caught !== null || left === 0
  const won = caught === null ? null : pond.ducks[caught]!.prize
  /** It takes a moment to come up and be turned over, and nothing on the page says what it is until you have seen it. */
  const [hasComeUp, setHasComeUp] = useState(false)
  const isUp = caught !== null && (isCalm || hasComeUp)
  useEffect(() => {
    if (caught === null)
      return
    const timer = setTimeout(() => {
      setHasComeUp(true)
      sound.play('winner')
    }, isCalm ? 0 : COMES_UP)
    return () => clearTimeout(timer)
  }, [caught, isCalm])
  const isReady = useLookFirst(caught === null ? isOver : isUp)
  const main = useKeptPlace(isOver)
  /** Half way through a go there is nothing to say, and it only goes. */
  const leave = () => play.act(before => toldAfter(village, before, 'hook-a-duck', won))

  /** The hook goes down as the thumb lands: a ring does not wait for it to come up again. */
  const hasLanded = useRef(false)
  function press() {
    if (isOver)
      return isReady ? leave() : undefined
    lower()
  }
  function land({ button }: PointerEvent) {
    if (button > 0 || (isOver && !isReady))
      return
    haptics.tick('light')
    hasLanded.current = !isOver
    if (!isOver)
      lower()
  }
  function lift({ detail }: MouseEvent) {
    // The end of a press that has already done its work. A keyboard or a screen reader never landed anywhere.
    const isDone = detail > 0 && hasLanded.current
    hasLanded.current = false
    if (!isDone)
      press()
  }

  function onPicture(event: PointerEvent<HTMLElement>) {
    if (isOver || event.button > 0)
      return
    haptics.tick('light')
    if (!isHeld)
      return lower()
    const { left: edge, top } = event.currentTarget.getBoundingClientRect()
    const [x, y] = [(event.clientX - edge) / pixel, (event.clientY - top) / pixel]
    const now = getNow()
    // The nearest, however far off, measured to the middle of the duck and not to the water under it.
    const far = now.ducks.map((_, duck) => onTheWater(plan, fromTheHook(now, duck))).map(at => Math.hypot(at.x - x, at.y - 7 - y))
    choose(far.indexOf(Math.min(...far)))
  }

  function step(by: 1 | -1) {
    choose(getNow().over + by)
  }
  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    if (isHeld && !isOver && (event.key === 'ArrowLeft' || event.key === 'ArrowRight')) {
      event.preventDefault()
      // The next one along the front goes to the right, and that one is behind it on the way round.
      return step(event.key === 'ArrowRight' ? 1 : -1)
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget) {
      event.preventDefault()
      if (!event.repeat)
        press()
    }
  }

  return (
    <MatPage
      title={POND_TITLE}
      picture={(
        <div ref={box} role="img" aria-label="Eight ducks on the water, each with a ring on its head, and a hook on a string" data-testid="pond" data-arrows data-haptics="none" className="relative size-full touch-none overflow-hidden" onPointerDown={onPicture}>
          <canvas ref={canvas} width={width} height={height} className="lf-bench ld-fade-in" style={{ width: width * pixel, height: height * pixel }} />
        </div>
      )}
      saying={pondSaying(pond, left, isUp)}
      longest={LONGEST_POND}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={(
        <>
          <button type="button" className={`btn btn-outline px-3 ${isOver ? 'invisible' : ''}`} onClick={leave}>Not now</button>
          <button ref={main} type="button" data-haptics="none" className="btn btn-primary flex-1 touch-manipulation px-1" aria-disabled={(isOver && !isReady) || undefined} onPointerDown={land} onClick={lift}>
            {isOver && isReady ? 'Back to the pier' : 'Lower the hook'}
          </button>
        </>
      )}
    >
      <p className="sr-only">There’s a small sound as each duck comes to the hook. Or hold the water, and the left and right arrow keys go from one duck to the next. Nobody can tell them apart.</p>
      <PrizeList kinds={kinds} won={isUp ? won!.kind : null} />
      <div className={`flex gap-2 ${isOver ? 'invisible' : ''}`}>
        <button type="button" aria-label="The duck before" className={`lf-turn ${isHeld ? '' : 'invisible'}`} onClick={() => step(-1)}>
          <span aria-hidden="true">←</span>
        </button>
        <button type="button" className="btn btn-outline min-h-11 flex-1 px-1" onClick={isHeld ? letGo : hold}>{isHeld ? 'Let it run' : 'Hold the water'}</button>
        <button type="button" aria-label="The next duck" className={`lf-turn ${isHeld ? '' : 'invisible'}`} onClick={() => step(1)}>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </MatPage>
  )
}
