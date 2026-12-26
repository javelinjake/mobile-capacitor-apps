import type { LayerState } from '@ld/little-fixing-core'
import type { Came, Moment } from './paint-line'
import { goodShare, layerDone, layerSkill, steadyHand } from '@ld/little-fixing-core'
import { useCallback, useEffect, useRef, useState } from 'react'

export type Phase = 'waiting' | 'laying' | 'over'

/** Milliseconds to look at how it came out before the page goes. A nest takes longest to believe. */
const LAST_LOOK = { neat: 1700, fine: 1300, lost: 1900 } as const
/** The usual way goes down this many times as fast, by itself. */
const QUICK = 5
/** One frame of a phone that draws sixty in a second. */
const FRAME = 1000 / 60

export interface Line {
  phase: Phase
  result: Came | null
  /** Changes the moment you press or let go, and never while you hold. */
  hold: (isHeld: boolean) => void
  /** It goes down by itself, as somebody who knows how would do it. */
  layItself: () => void
}

/**
 * The line going down. `onMoment` is called for every frame while anything is moving, and once whenever something changes,
 * so the picture and the sound follow it without the page being drawn again sixty times a second. Nothing runs before you
 * first hold, or once it is over.
 */
export function useLine({ begin, isCalm, onMoment, onOver, onLeave }: {
  begin: LayerState
  isCalm: boolean
  onMoment: (moment: Moment, soFar: number) => void
  onOver: (result: Came) => void
  /** There has been time to look at how it came out. */
  onLeave: (result: Came) => void
}): Line {
  const [phase, setPhase] = useState<Phase>('waiting')
  const [result, setResult] = useState<Came | null>(null)
  const state = useRef(begin)
  const isHeld = useRef(false)
  const isByItself = useRef(false)
  const after = useRef(0)
  const call = useRef({ onMoment, onOver, onLeave })
  useEffect(() => {
    call.current = { onMoment, onOver, onLeave }
  })

  const show = useCallback((came: Came | null) => {
    const now = state.current
    // How much of the whole line is good so far, so it only ever goes up.
    const soFar = goodShare(now) * layerDone(now)
    call.current.onMoment({ state: now, isHeld: isHeld.current, after: after.current, result: came, isCalm }, soFar)
  }, [isCalm])

  const move = useCallback((ms: number) => {
    if (!isByItself.current) {
      // The quickest tap there is has let go before the first frame, and it starts the line like any other.
      state.current = layerSkill.move(state.current, { ms, isHeld: isHeld.current || layerDone(state.current) === 0 })
      return
    }
    for (let frame = 0; frame < Math.max(1, Math.round(ms / FRAME)) * QUICK; frame++) {
      isHeld.current = steadyHand(state.current) || layerDone(state.current) === 0
      state.current = layerSkill.move(state.current, { ms: FRAME, isHeld: isHeld.current })
    }
  }, [])

  // The picture as it is before anything has happened, and again whenever the screen changes shape.
  useEffect(() => {
    show(result)
  })

  useEffect(() => {
    if (phase === 'waiting')
      return
    let before = performance.now()
    let frame = requestAnimationFrame(function next(now) {
      const ms = Math.max(0, now - before)
      before = now
      if (phase === 'laying') {
        move(ms)
        const came = layerSkill.result(state.current)
        show(came as Came | null)
        if (came) {
          isHeld.current = false
          setResult(came as Came | null)
          setPhase('over')
          call.current.onOver(came as 'neat')
          return
        }
      }
      else {
        after.current += ms
        show(result)
        if (after.current >= LAST_LOOK[result!])
          return call.current.onLeave(result!)
      }
      frame = requestAnimationFrame(next)
    })
    return () => cancelAnimationFrame(frame)
  }, [phase, result, move, show])

  const hold = useCallback((next: boolean) => {
    if (isByItself.current || isHeld.current === next)
      return
    isHeld.current = next
    if (next)
      setPhase(now => now === 'waiting' ? 'laying' : now)
  }, [])

  const layItself = useCallback(() => {
    isByItself.current = true
    setPhase(now => now === 'waiting' ? 'laying' : now)
  }, [])

  return { phase, result, hold, layItself }
}
