import type { InCase, Over, WhySlipped } from '@ld/little-fixing-core'
import type { Came, Dropping } from './drop'
import type { Spot } from './plan'
import type { Swing } from './swing'
import { CLAW, CLAW_STARTS, slideTo } from '@ld/little-fixing-core'
import { useCallback, useEffect, useRef, useState } from 'react'
import { CONFETTI_LASTS } from '../confetti'
import { dropAt, TAKES } from './drop'
import { hangStill, swingTo } from './swing'

const LONGEST_FRAME = 100

export interface ClawFrame {
  swing: Swing
  over: Over
  drop: Dropping | null
  on: InCase | null
  came: Came | null
  /** Milliseconds since it was all over. */
  after: number
}

/** One drop, from the moment you let it go: what the rules said would come of it, what it came down on, and why it slipped. */
interface Drop {
  came: Came
  on: InCase | null
  why?: WhySlipped
}

const between = (value: number, most: number) => Math.max(0, Math.min(most, value))

/**
 * The claw over the case. The truck goes after your thumb, the claw swings along behind it, and a drop is shown from
 * beginning to end. `onFrame` is called for each frame while anything is moving, and once whenever something changes. When
 * everything is hanging still, nothing runs.
 */
export function useClaw({ isCalm, onFrame, onStep, onShut, onLost, onOut }: {
  isCalm: boolean
  onFrame: (frame: ClawFrame) => void
  /** One notch along or back. */
  onStep: () => void
  onShut: () => void
  /** It has slipped off, or gone down the chute. */
  onLost: () => void
  onOut: () => void
}) {
  const [over, setOver] = useState<Over>(CLAW_STARTS)
  const [drop, setDrop] = useState<Drop | null>(null)
  /** What came of the last one, once it has been seen. A slip or a prize stays, and anything else goes when you move. */
  const [came, setCame] = useState<Came | null>(null)

  const now = useRef({ over: CLAW_STARTS as Over, wants: CLAW_STARTS as Spot, swing: hangStill(CLAW_STARTS), drop: null as Drop | null, since: 0, shows: null as Dropping | null })
  const frame = useRef(0)
  const call = useRef({ onFrame, onStep, onShut, onLost, onOut })
  useEffect(() => {
    call.current = { onFrame, onStep, onShut, onLost, onOut }
  })

  const show = useCallback(() => {
    const { swing, over: at, drop: dropped, shows, since } = now.current
    call.current.onFrame({ swing, over: at, drop: shows, on: dropped?.on ?? null, came: dropped?.came ?? null, after: dropped ? Math.max(0, since - TAKES[dropped.came]) : 0 })
  }, [])

  /** Everything a little later. False once there is nothing left that moves. */
  const move = useCallback((ms: number): boolean => {
    const state = now.current
    const { drop: dropped, shows: before } = state
    if (dropped) {
      state.since += ms
      const next = dropAt(dropped.came, state.since)
      state.shows = next
      if (next.isShut && !before?.isShut)
        call.current.onShut()
      if (next.fallen > 0 && !before?.fallen)
        (dropped.came === 'won' ? call.current.onOut : call.current.onLost)()
      if (next.isOver && !before?.isOver) {
        setCame(dropped.came)
        // Air and the bear are not a go, so it is ready for another.
        if (dropped.came === 'floor' || dropped.came === 'bear') {
          Object.assign(state, { drop: null, shows: null, since: 0 })
          setDrop(null)
        }
      }
    }
    const isOut = state.drop?.came === 'won' && (state.shows?.isCarrying || state.shows?.isOver)
    const swung = swingTo(state.swing, isOut ? CLAW_STARTS : state.wants, ms, isCalm)
    const isSwinging = swung !== state.swing
    state.swing = swung
    const lasts = state.drop ? TAKES[state.drop.came] + (state.drop.came === 'won' ? CONFETTI_LASTS : 0) : 0
    return isSwinging || state.since < lasts
  }, [isCalm])

  /** Sets it all going, if it is not going already. */
  const wake = useCallback(() => {
    if (isCalm) {
      const { drop: dropped } = now.current
      move(dropped ? TAKES[dropped.came] : 0)
      return show()
    }
    if (frame.current)
      return
    let before = performance.now()
    frame.current = requestAnimationFrame(function next(at) {
      const isBusy = move(Math.max(0, Math.min(LONGEST_FRAME, at - before)))
      before = at
      show()
      frame.current = isBusy ? requestAnimationFrame(next) : 0
    })
  }, [isCalm, move, show])
  useEffect(() => () => {
    cancelAnimationFrame(frame.current)
    frame.current = 0
  }, [])

  // The picture as it is now, whenever the page is drawn.
  useEffect(show)

  /** As far as the glass lets it. Between two squares it is over the nearer one. */
  const slide = useCallback((to: Partial<Spot>) => {
    const state = now.current
    if (state.drop)
      return
    const wants = { across: between(to.across ?? state.over.across, CLAW.across - 1), back: between(to.back ?? state.over.back, CLAW.back - 1) }
    state.wants = wants
    const next = slideTo(state.over, { across: Math.round(wants.across), back: Math.round(wants.back) })
    if (next !== state.over) {
      state.over = next
      setOver(next)
      setCame(null)
      call.current.onStep()
    }
    wake()
  }, [wake])

  const letDown = useCallback((next: Drop) => {
    const state = now.current
    if (state.drop)
      return
    Object.assign(state, { drop: next, since: 0, shows: null, wants: state.over })
    setCame(null)
    setDrop(next)
    wake()
  }, [wake])

  return { over, came, drop, slide, letDown, getOver: useCallback(() => now.current.over, []) }
}
