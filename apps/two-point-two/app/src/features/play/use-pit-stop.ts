import type { Go, Pad, Stop, StopOptions } from '@ld/two-point-two-core'
import type { Fingers } from './fingers'
import type { Shown } from './shown'
import { createRenderLoop } from '@ld/game'
import { useEffect, useRef, useState } from 'react'
import { frameNow, touchTime } from '@/lib/clock'
import { timeWords } from '@/lib/words'
import { writeClock } from '@/lib/write-clock'
import { createDrawing } from './drawing'
import { createFingers } from './fingers'
import { make } from './noises'
import { createRun } from './run'
import { isSameShown, shownFor } from './shown'

/** How far off the edge of a pad a thumb can roll before it has let go, in CSS pixels. */
const SLACK = 28

export interface PitStop {
  go: Go
  options?: StopOptions
  /** Tap to hold, tap to let go. */
  isTapping: boolean
  isLeftHanded: boolean
  /** Less movement. */
  isStill: boolean
  /** The car has come into sight, and from here the go counts. */
  onBegin?: () => void
  onEnd: (stop: Stop) => void
  /** The game was left in the middle of a go that had begun. Left out, another one starts on the way back. */
  onLeft?: () => void
}

const padOf = (target: EventTarget | null) => target instanceof Element ? target.closest<HTMLElement>('[data-pad]') : null
const NOTHING_YET: Shown = { job: 'jackUp', prompt: 'Box, box', jack: { isHeld: false, word: 'wait' }, gun: { isHeld: false, word: 'wait' } }

/** Hands every finger on the stage to `fingers`, by its own id and its own time. Returns the way to stop. */
function followFingers(stage: HTMLElement, fingers: Fingers): () => void {
  const listening = new AbortController()
  const listen = <Kind extends keyof HTMLElementEventMap>(kind: Kind, heard: (event: HTMLElementEventMap[Kind]) => void) =>
    stage.addEventListener(kind, heard, { signal: listening.signal, passive: false })
  const edges = new Map<string, DOMRect>()

  function isOn(pad: Pad, x: number, y: number): boolean {
    const edge = edges.get(pad)
    return !edge || (x > edge.left - SLACK && x < edge.right + SLACK && y > edge.top - SLACK && y < edge.bottom + SLACK)
  }

  listen('pointerdown', (event) => {
    const pad = padOf(event.target)
    if (!pad || event.button !== 0)
      return
    const name = pad.dataset.pad as Pad
    edges.set(name, pad.getBoundingClientRect())
    fingers.down(name, { id: event.pointerId, x: event.clientX, y: event.clientY, at: touchTime(event) })
  })
  listen('pointermove', (event) => {
    // A phone saves up the moves between two frames. Each still has the time it really happened.
    const moves = event.getCoalescedEvents?.() ?? []
    for (const move of moves.length > 0 ? moves : [event])
      fingers.move({ id: event.pointerId, x: move.clientX, y: move.clientY, at: touchTime(move) }, isOn)
  })
  listen('pointerup', event => fingers.up(event.pointerId, touchTime(event)))
  listen('pointercancel', event => fingers.up(event.pointerId, touchTime(event)))
  // A screen reader or a switch presses a button without a pointer.
  listen('click', (event) => {
    const pad = padOf(event.target)
    if (pad && event.detail === 0)
      fingers.toggle(pad.dataset.pad as Pad, touchTime(event))
  })
  // No magnifying glass, double tap to zoom or menu under a thumb that is only holding on.
  listen('touchstart', event => void (padOf(event.target) && event.cancelable && event.preventDefault()))
  listen('contextmenu', event => event.preventDefault())
  return () => listening.abort()
}

const TYRE_KEYS = ['Space', 'KeyT', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']

/** A and L for the two pads as they are on screen, and the space bar for the tyre. */
function followKeys(fingers: Fingers, isTapping: boolean, isLeftHanded: boolean): () => void {
  const listening = new AbortController()
  const [left, right] = isLeftHanded ? ['gun', 'jack'] as const : ['jack', 'gun'] as const
  const padFor = ({ code }: KeyboardEvent): Pad | undefined => code === 'KeyA' ? left : code === 'KeyL' ? right : TYRE_KEYS.includes(code) ? 'tyre' : undefined

  window.addEventListener('keydown', (event) => {
    const pad = padFor(event)
    // The space bar on a button is a press of that button, wherever it is.
    if (!pad || event.repeat || event.metaKey || event.ctrlKey || event.altKey || (event.code === 'Space' && event.target instanceof HTMLButtonElement))
      return
    event.preventDefault()
    if (isTapping)
      fingers.toggle(pad, touchTime(event))
    else
      fingers.hold(pad, touchTime(event))
  }, { signal: listening.signal })
  window.addEventListener('keyup', (event) => {
    const pad = padFor(event)
    if (pad && pad !== 'tyre' && !isTapping)
      fingers.letGoOf(pad, touchTime(event))
  }, { signal: listening.signal })
  return () => listening.abort()
}

/** Runs a stop on the page: the car, the clock, the fingers and the noises. React only hears about what changes in words. */
export function usePitStop({ go, options, isTapping, isLeftHanded, isStill, ...handlers }: PitStop) {
  const stage = useRef<HTMLDivElement>(null)
  const scene = useRef<SVGSVGElement>(null)
  const clock = useRef<HTMLSpanElement>(null)
  const latest = useRef(handlers)
  const [shown, setShown] = useState<Shown>(NOTHING_YET)
  /** Counts the times the car has been sent round again because the game was left before the stop had begun. */
  const [round, setRound] = useState(0)

  useEffect(() => {
    latest.current = handlers
  })

  useEffect(() => {
    if (!stage.current || !scene.current || document.hidden)
      return
    const run = createRun({ go, options, startsAt: frameNow(), onBegin: () => latest.current.onBegin?.() })
    const fingers = createFingers({ isTapping, onTouch: run.touch })
    const draw = createDrawing(scene.current, isStill)
    const face = clock.current!
    let words = NOTHING_YET
    let isDone = false

    const loop = createRenderLoop({
      // Every frame the screen has, always. A stop is over before there would be any sense in drawing less.
      tier: 'smooth',
      pacing: { floor: 'smooth' },
      render: ({ now }) => {
        const moment = run.momentAt(now)
        make(moment.noises)
        draw({ ...moment, ways: run.ways })
        writeClock(face, timeWords(moment.seen.clock))
        const next = shownFor(moment.seen, moment.at, isTapping)
        if (!isSameShown(words, next)) {
          words = next
          setShown(next)
        }
        if (moment.isFinished && !isDone) {
          isDone = true
          loop.stop()
          latest.current.onEnd(run.stop())
        }
      },
    })

    function onHide() {
      if (!document.hidden || isDone)
        return
      loop.stop()
      isDone = true
      if (run.isOver())
        latest.current.onEnd(run.stop())
      else if (run.hasBegun() && latest.current.onLeft)
        latest.current.onLeft()
    }

    const stopFingers = followFingers(stage.current, fingers)
    const stopKeys = followKeys(fingers, isTapping, isLeftHanded)
    document.addEventListener('visibilitychange', onHide)
    loop.start()
    return () => {
      isDone = true
      loop.stop()
      stopFingers()
      stopKeys()
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [go, options, isTapping, isLeftHanded, isStill, round])

  useEffect(() => {
    const onReturn = () => void (document.hidden || setRound(count => count + 1))
    document.addEventListener('visibilitychange', onReturn)
    return () => document.removeEventListener('visibilitychange', onReturn)
  }, [])

  return { stage, scene, clock, shown }
}
