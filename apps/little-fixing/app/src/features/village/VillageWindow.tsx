import type { View } from '@ld/little-fixing-core'
import type { Ref } from 'react'
import type { Session } from '@/game/session'
import type { Box } from '@/lib/layout'
import type { World } from '@/world/world'
import { isOpenGround } from '@ld/little-fixing-core'
import { useEffect, useImperativeHandle, useRef, useState } from 'react'

export interface VillageHandle {
  /** A tap at this place on the screen. */
  tapAt: (x: number, y: number) => void
  /** Whether somebody, something or a door is there to be tapped. */
  isSomethingAt: (x: number, y: number) => boolean
}

/** Seconds to wait for the phone to give its graphics back before drawing on a new canvas instead. */
const WAIT_FOR_GRAPHICS = 1

/**
 * The village itself: a small canvas Phaser draws on, stretched so each art pixel is a square of whole device pixels. It
 * stays the same element whichever way up the phone is, so turning it never starts the game again.
 */
export function VillageWindow({ ref, session, box, view, bottomRoom, wordsRoom, aside, isCalm, tapsGround }: {
  ref: Ref<VillageHandle>
  session: Session
  box: Box
  view: View
  /** Points kept clear under the map for the words along the bottom. */
  bottomRoom: number
  /** Points at the bottom of the picture that are behind the words while somebody talks. */
  wordsRoom: number
  /** Points the picture slides to the left, out from under a page on the right. */
  aside: number
  isCalm: boolean
  /** Whether a tap on open ground walks you there. One on a person, a door or a thing always does. */
  tapsGround: boolean
}) {
  const host = useRef<HTMLDivElement>(null)
  const world = useRef<World | null>(null)
  const [state, setState] = useState<'loading' | 'ready' | 'lost' | 'failed'>('loading')
  const [tries, setTries] = useState(0)
  const latest = useRef({ view, isCalm, bottomRoom, wordsRoom, aside })

  useEffect(() => {
    latest.current = { view, isCalm, bottomRoom, wordsRoom, aside }
    world.current?.resize(view)
  }, [view, isCalm, bottomRoom, wordsRoom, aside])

  useEffect(() => {
    let isCancelled = false
    import('@/world/world').then(({ createWorld }) => {
      if (isCancelled || !host.current)
        return
      world.current = createWorld({
        host: host.current,
        session,
        size: latest.current.view,
        isCalm: () => latest.current.isCalm,
        bottomRoom: () => Math.ceil(latest.current.bottomRoom / latest.current.view.scale),
        wordsRoom: () => Math.ceil(latest.current.wordsRoom / latest.current.view.scale),
        aside: () => latest.current.aside / latest.current.view.scale,
        onLost: (isLost) => {
          if (!isCancelled)
            setState(isLost ? 'lost' : 'ready')
        },
        onTrouble: () => {
          if (!isCancelled)
            setState('failed')
        },
      })
      setState('ready')
    }).catch(() => {
      if (!isCancelled)
        setState('failed')
    })
    return () => {
      isCancelled = true
      world.current?.destroy()
      world.current = null
    }
  }, [session, tries])

  // The phone took the graphics away. Often it gives them straight back; if not, start the picture on a new canvas.
  useEffect(() => {
    if (state !== 'lost')
      return
    const timer = setTimeout(setTries, WAIT_FOR_GRAPHICS * 1000, (count: number) => count + 1)
    return () => clearTimeout(timer)
  }, [state])

  function tileAt(x: number, y: number) {
    const rect = host.current?.getBoundingClientRect()
    return rect && world.current?.tileAt((x - rect.left) / view.scale, (y - rect.top) / view.scale)
  }
  function tapAt(x: number, y: number) {
    const tile = tileAt(x, y)
    if (tile)
      session.tap(tile, tapsGround)
  }
  function isSomethingAt(x: number, y: number) {
    const tile = tileAt(x, y)
    return !!tile && !isOpenGround(session.room, session.save, tile, session.actors)
  }
  useImperativeHandle(ref, () => ({ tapAt, isSomethingAt }))

  return (
    <div className="absolute overflow-hidden bg-neutral" style={box}>
      <div
        ref={host}
        role="img"
        // What is in it is said by `Listening`, each time you stop.
        aria-label="The village"
        data-testid="village"
        // The tap works as the finger lands. Held, so the browser does not also click as it lifts, on whatever page it opened.
        data-hold
        className="lf-village size-full touch-none"
        onPointerDown={event => tapAt(event.clientX, event.clientY)}
      />
      {state === 'loading' || state === 'lost' ? <p className="absolute inset-0 grid place-items-center bg-neutral text-neutral-content">Printing the village…</p> : null}
      {state === 'failed'
        ? (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-neutral p-4 text-center text-neutral-content" role="alert">
              <p>The picture won’t start. Your game is still here.</p>
              <button
                type="button"
                // Over the buttons and the ground they keep, which in half of a split screen is all of the middle.
                className="btn btn-primary relative z-10"
                onClick={() => {
                  setState('loading')
                  setTries(count => count + 1)
                }}
              >
                Try again
              </button>
            </div>
          )
        : null}
    </div>
  )
}
