import type { Stage } from '@/lib/scene'
import { useCallback, useEffect, useImperativeHandle, useRef } from 'react'
import { haptics } from '@/lib/feedback'
import { Floaters } from '@/lib/floaters'
import { money } from '@/lib/game/display'
import { game } from '@/lib/game/game'
import { playDig, playSound } from '@/lib/sounds'

/** A finger held down taps for you, a bit slower than a quick thumb. */
const HOLD_AFTER_MS = 320
const HOLD_EVERY_MS = 190
/** Taps after which the player has plainly understood. */
const SHOWN_UNTIL = 8

export interface Rising { show: (where: { x: number, y: number }, text: string, kind: 'bucket' | 'bonus') => void }

/**
 * The whole hole is the button. Every finger that lands digs where it lands, at once, so two thumbs dig twice as fast, and
 * one held down keeps digging. Over it rises what taps, buckets and finds have brought in.
 */
export function TapLayer({ stage, taps, still, rising }: {
  stage: Stage | null
  taps: number
  still: boolean
  /** How the rest of the screen puts a number up here. */
  rising: React.Ref<Rising>
}) {
  const floaters = useRef<Floaters | null>(null)
  const surface = useRef<HTMLButtonElement>(null)
  const held = useRef(new Map<number, { x: number, y: number, timer: ReturnType<typeof setTimeout> }>())
  const layer = useCallback((element: HTMLDivElement | null) => {
    if (!element)
      return
    const made = new Floaters(element)
    floaters.current = made
    return () => {
      floaters.current = null
      made.dispose()
    }
  }, [])

  useImperativeHandle(rising, () => ({
    show: ({ x, y }, text, kind) => {
      const wide = surface.current?.clientWidth ?? 0
      floaters.current?.show(Math.min(wide - 60, Math.max(60, x)), y, text, kind, still)
    },
  }), [still])

  const dig = (x: number, y: number) => {
    const result = game.tap()
    if (!result)
      return
    stage?.tap(x, y, result.lump)
    floaters.current?.show(x, y - 18, `+${money(result.earned)}`, result.lump ? 'lump' : 'tap', still)
    haptics.tick(result.lump ? 'heavy' : 'light')
    if (result.lump)
      playSound('lump')
    else
      playDig()
  }
  const latest = useRef(dig)
  latest.current = dig

  const letGo = (pointer: number) => {
    const finger = held.current.get(pointer)
    if (finger)
      clearTimeout(finger.timer)
    held.current.delete(pointer)
  }
  useEffect(() => {
    const fingers = held.current
    return () => {
      for (const { timer } of fingers.values())
        clearTimeout(timer)
      fingers.clear()
    }
  }, [])

  const spot = (event: React.PointerEvent) => {
    const box = event.currentTarget.getBoundingClientRect()
    return { x: event.clientX - box.left, y: event.clientY - box.top }
  }

  return (
    <>
      <button
        ref={surface}
        type="button"
        aria-label="Tap the hole to dig faster"
        data-testid="dig"
        data-haptics="none"
        className="absolute inset-0 touch-none outline-offset-[-4px]"
        onPointerDown={(event) => {
          if (event.button !== 0)
            return
          const at = spot(event)
          dig(at.x, at.y)
          const again = () => {
            const finger = held.current.get(event.pointerId)
            if (!finger)
              return
            latest.current(finger.x, finger.y)
            finger.timer = setTimeout(again, HOLD_EVERY_MS)
          }
          letGo(event.pointerId)
          held.current.set(event.pointerId, { ...at, timer: setTimeout(again, HOLD_AFTER_MS) })
        }}
        onPointerMove={(event) => {
          const finger = held.current.get(event.pointerId)
          if (finger)
            Object.assign(finger, spot(event))
        }}
        onPointerUp={event => letGo(event.pointerId)}
        onPointerCancel={event => letGo(event.pointerId)}
        onPointerLeave={event => letGo(event.pointerId)}
        onContextMenu={event => event.preventDefault()}
        onClick={(event) => {
          // A finger has dug already: a click with no pointer behind it is a key or a screen reader.
          if (event.detail !== 0)
            return
          const box = event.currentTarget.getBoundingClientRect()
          dig(box.width * 0.4, box.height * 0.62)
        }}
      >
        {taps < SHOWN_UNTIL
          ? (
              <span className="pointer-events-none absolute left-[38%] top-[62%] flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" data-testid="tap-here">
                <span className="dt-here size-24 rounded-full border-4 border-primary" aria-hidden="true" />
                <span className="dt-over -mt-2 whitespace-nowrap text-2xl font-extrabold">Tap to dig faster</span>
              </span>
            )
          : null}
      </button>
      <div ref={layer} className="pointer-events-none absolute inset-0 z-10 overflow-hidden" aria-hidden="true" />
    </>
  )
}
