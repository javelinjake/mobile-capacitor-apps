import type { Over } from '@ld/little-fixing-core'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { PageProps } from '@/components/page-props'
import type { ClawFrame } from '@/features/pier-games/claw/use-claw'
import { caseToday, CLAW_STARTS, dropClaw, gripOf, slideBy, toldAfter, underTheClaw, village } from '@ld/little-fixing-core'
import { useCallback, useMemo, useState } from 'react'
import { MatPage } from '@/components/MatPage'
import { PictureCanvas } from '@/components/PictureCanvas'
import { RoomFor } from '@/components/RoomFor'
import { InTheCase } from '@/features/pier-games/claw/InTheCase'
import { createCasePainter } from '@/features/pier-games/claw/paint-case'
import { planCase, spotUnder } from '@/features/pier-games/claw/plan'
import { Slides } from '@/features/pier-games/claw/Slides'
import { useClaw } from '@/features/pier-games/claw/use-claw'
import { useDrag } from '@/features/pier-games/claw/use-drag'
import { WAYS } from '@/features/pier-games/claw/ways'
import { useLookFirst } from '@/features/pier-games/use-look-first'
import { CLAW_TITLE, clawSaying, GRIPS, LONGEST_CLAW, LONGEST_GRIP } from '@/features/pier-games/words'
import { haptics } from '@/lib/feedback'
import { sound } from '@/lib/sound'
import { useCalm } from '@/lib/use-calm'
import { usePicture } from '@/lib/use-picture'

/**
 * The claw. Slide it along and back, by the glass, the buttons or the arrow keys, and drop it. There is nothing to time.
 * What comes of it is settled the moment it is dropped, by the finger you fitted, and the rest is watching.
 */
export function ClawPanel({ shown: { save }, style, play }: PageProps<'claw'>) {
  const isCalm = useCalm()
  // As it was when you walked up to it. Winning something would change what is in it.
  const [things] = useState(() => caseToday(village, save))
  const grip = gripOf(village, save)

  const picture = usePicture(420)
  const { width, height, pixel, brush } = picture
  const plan = useMemo(() => planCase(width, height), [width, height])
  const paint = useMemo(() => createCasePainter(plan, things, grip), [plan, things, grip])
  const onFrame = useCallback(({ came, ...moment }: ClawFrame) => {
    const on = brush()
    if (!on)
      return
    paint(on, { ...moment, isWon: came === 'won', isCalm })
  }, [brush, isCalm, paint])

  const { over, came, drop: dropped, slide, letDown, getOver } = useClaw({
    isCalm,
    onFrame,
    onStep: () => sound.play('claw-step'),
    onShut: () => sound.play('claw-shut'),
    onLost: () => sound.play('claw-slip'),
    onOut: () => sound.play('claw-chute'),
  })
  const isOver = came === 'slipped' || came === 'won'
  const isGoing = dropped !== null && !isOver
  const isReady = useLookFirst(isOver)
  const won = dropped?.came === 'won' ? dropped.on : null
  const under = won ? { thing: won, isMiddle: true } : underTheClaw(things, over)
  /** Nothing has been touched yet, so it says what to do. */
  const isNew = over === CLAW_STARTS && came === null
  const saying = isGoing ? 'going' : came === 'slipped' ? dropped?.why ?? 'luck' : came ?? (isNew ? 'start' : null)

  function drop() {
    if (isGoing || isOver)
      return
    const { came: comes, thing, why } = dropClaw(village, save, things, over)
    // Kept at once, so closing the page while it is still coming up loses nothing.
    play.act(before => ({ save: dropClaw(village, before, things, over).save, says: [] }), true)
    sound.play('claw-down')
    letDown({ came: comes, on: thing, why })
  }
  /** Half way through a go there is nothing to say, and it only goes. */
  const leave = () => play.act(before => toldAfter(village, before, 'claw', won?.prize ?? null))
  const press = () => isOver ? isReady && leave() : drop()
  const slideOn = (by: Partial<Over>) => slide(slideBy(getOver(), by))

  const handlers = useDrag({
    step: { across: plan.cell * pixel, back: plan.row * pixel },
    getOver,
    onSlide: slide,
    onTap(event: PointerEvent<HTMLElement>) {
      const { left, top } = event.currentTarget.getBoundingClientRect()
      haptics.tick('light')
      slide(spotUnder(plan, (event.clientX - left) / pixel, (event.clientY - top) / pixel))
    },
  })

  function onKeyDown(event: KeyboardEvent<HTMLElement>) {
    const way = WAYS.find(({ key }) => key === event.key)
    if (way) {
      event.preventDefault()
      return slideOn(way.by)
    }
    if ((event.key === 'Enter' || event.key === ' ') && event.target === event.currentTarget) {
      event.preventDefault()
      if (!event.repeat)
        press()
    }
  }

  return (
    <MatPage
      title={CLAW_TITLE}
      picture={(
        <div ref={picture.box} role="img" aria-label="The case, with the claw hanging over what is in it" data-testid="case" data-arrows data-hold data-haptics="none" className="relative size-full touch-none overflow-hidden" {...handlers}>
          <PictureCanvas picture={picture} />
        </div>
      )}
      saying={clawSaying(saying, over, under)}
      longest={LONGEST_CLAW}
      style={style}
      isCalm={isCalm}
      onClose={leave}
      onKeyDown={onKeyDown}
      foot={(
        <>
          <button type="button" className={`btn btn-outline px-3 ${isOver ? 'invisible' : ''}`} onClick={leave}>Not now</button>
          <button type="button" className="btn btn-primary flex-1 px-1" aria-disabled={isGoing || (isOver && !isReady) || undefined} onClick={press}>{isOver && isReady ? 'Step back' : 'Drop it'}</button>
        </>
      )}
    >
      <InTheCase things={things.filter(thing => thing !== won)} isOff={isGoing || isOver} onGo={slide} />
      <Slides over={over} isOff={isGoing || isOver} onSlide={slideOn} />
      <RoomFor longest={LONGEST_GRIP}><p>{GRIPS[grip]}</p></RoomFor>
    </MatPage>
  )
}
