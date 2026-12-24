import type { Field, Flock, Go } from '@ld/thatll-do-core'
import type { Ending, Tally } from './play-loop'
import type { Steering } from './steering'
import type { Painter } from '@/components/field/painter'
import type { Room } from '@/components/field/view'
import { createRenderLoop } from '@ld/game'
import { useAppState } from '@ld/native/react'
import { dogOf } from '@ld/thatll-do-core'
import { createRng } from '@ld/utils/random/rng'
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from 'react'
import { createPainter, dotsPerPixel } from '@/components/field/painter'
import { COATS } from '@/config/theme.config'
import { isMockBuild } from '@/lib/build'
import { haptics } from '@/lib/haptics'
import { setPlaying } from '@/lib/playing'
import { game } from '@/lib/save/game'
import { hearFlock, hushFlock, playSound, setInField } from '@/lib/sounds/sounds'
import { closerAt, duskAt, gatePan, LATE, shakeAt, watchForScatter } from './feedback'
import { createPlayLoop } from './play-loop'
import { createSteering } from './steering'

/** A field about to be played. */
export interface Round {
  field: Field
  flock: Flock
  /** Until dusk. */
  seconds: number
  /** There is no clock. */
  noDusk: boolean
  /** Names the go, so two of them do not bleat alike. */
  seed: string
}

/** `ready`: nobody has moved yet, and the clock waits. `paused`: with the pause sheet, or a card, up. */
export type Phase = 'ready' | 'running' | 'paused' | 'over'

/** How long somebody has to run before it is clear that they know how, and How to run goes. */
const LEARNT_AFTER = 2
const LISTEN_EVERY = 0.1
/** The flock settles down after the gate shuts, then nothing moves until the next field. */
const SETTLES_FOR = 5000

export interface Play {
  phase: Phase
  tally: Tally
  steering: Steering
  /** The card about charging in, the first time it happens. */
  isTooClose: boolean
  pause: () => void
  carryOn: () => void
  callItADay: () => void
}

/** Less movement, here or in the phone's own settings: the camera jumps to its place, and nothing shakes. */
const isCalm = () => document.documentElement.classList.contains('reduce-effects')

const padsNow = () => typeof navigator.getGamepads === 'function' ? navigator.getGamepads() : []

/** Everything that is not on the screen, but is felt or heard. It outlasts a pause. */
function createSenses(round: Round) {
  const { field, flock } = round
  const scatter = watchForScatter()
  const { next } = createRng(`${round.seed} bleats`)
  let sinceHeard = 0
  let sinceScatter = Infinity
  let beeps = 0
  let hasOwlCalled = false

  return {
    /** The field moved on by this many seconds. True at the moment they scatter. */
    after(seconds: number, home: number): boolean {
      sinceHeard += seconds
      sinceScatter += seconds
      if (sinceHeard >= LISTEN_EVERY) {
        hearFlock(flock, field, sinceHeard, next)
        sinceHeard = 0
      }
      if (flock.car && flock.car.beeps > beeps)
        playSound('beep', 0.5, { pan: Math.max(-1, Math.min(1, flock.car.x / field.width * 2 - 1)) })
      beeps = flock.car?.beeps ?? 0
      if (!round.noDusk && !hasOwlCalled && round.seconds - flock.seconds < LATE) {
        hasOwlCalled = true
        playSound('owl', 0.6, { pan: 0.5 })
      }
      const hasScattered = scatter.look(flock, home, seconds)
      if (hasScattered) {
        sinceScatter = 0
        haptics.buzz('warning')
        playSound('ewe', 0.7, { rate: 1.12, pan: -0.2 })
      }
      return hasScattered
    },
    shake: () => shakeAt(sinceScatter),
  }
}

/** The last of it: the gate shuts if they are all in, and the shepherd says it. */
function endWith(ending: Ending, field: Field) {
  hushFlock()
  if (ending === 'home') {
    haptics.buzz('success')
    playSound('gate', 0.9, { pan: gatePan(field) })
    setTimeout(playSound, 450, 'thatllDo', 0.7)
  }
  else {
    playSound('thatllDo', 0.7)
  }
}

/** One go at a field: the drawing, the steering, the clock, and what happens when it ends. */
export function usePlay(round: Round, { canvas, room, onBegin, onOver }: {
  canvas: { current: HTMLCanvasElement | null }
  room: Room | null
  onBegin: () => void
  onOver: (go: Go, ending: Ending) => void
}): Play {
  const [loop] = useState(() => createPlayLoop({ ...round, seconds: round.noDusk ? null : round.seconds }))
  const [steering] = useState(() => createSteering(() => game.getView().save.settings.steering))
  const [senses] = useState(() => createSenses(round))
  const [phase, setPhase] = useState<Phase>('ready')
  const [isTooClose, setTooClose] = useState(false)
  const tally = useSyncExternalStore(loop.subscribe, loop.getTally)
  const painter = useRef<Painter | null>(null)
  const ran = useRef(0)
  const pausedFrom = useRef<'ready' | 'running'>('ready')
  const { isActive } = useAppState()
  // What the drawing loop reads. It outlives any one render, so it never holds an old phase or an old callback.
  const now = useRef({ phase: phase as Phase, onBegin, onOver })
  useLayoutEffect(() => {
    now.current = { phase, onBegin, onOver }
  })

  const enter = useCallback((next: Phase) => {
    now.current.phase = next
    setPhase(next)
  }, [])

  const pause = useCallback(() => {
    if (now.current.phase !== 'running' && now.current.phase !== 'ready')
      return
    pausedFrom.current = now.current.phase
    steering.letGo()
    hushFlock()
    enter('paused')
  }, [enter, steering])

  const carryOn = useCallback(() => {
    if (now.current.phase !== 'paused')
      return
    setTooClose(false)
    enter(pausedFrom.current)
  }, [enter])

  useLayoutEffect(() => {
    if (!canvas.current || !room)
      return
    const { save } = game.getView()
    painter.current ??= createPainter(canvas.current, { ...round, look: { coat: COATS[dogOf(save)], outline: save.settings.outline, ring: save.settings.fearRing } })
    painter.current.resize(room, dotsPerPixel())
    // The first picture is there before the first frame, or it would flash.
    painter.current.paint({ seconds: 0, dusk: 0 })
  }, [canvas, room, round])

  const isMoving = phase !== 'paused' && isActive
  useEffect(() => {
    if (!isMoving)
      return
    let sinceOpen = now.current.phase === 'ready' ? 0 : Infinity
    let sinceOver = 0
    const frames = createRenderLoop({
      tier: 'standard',
      render({ delta }) {
        const view = painter.current?.view()
        if (!painter.current || !view)
          return
        const { shake } = game.getView().save.settings
        const pads = padsNow()
        const { field, flock } = round
        sinceOpen += delta / 1000

        if (now.current.phase === 'ready' && steering.isAsking(pads)) {
          enter('running')
          now.current.onBegin()
        }
        if (now.current.phase === 'running') {
          const want = steering.want(flock.dog, field, view, pads)
          const played = loop.pass(delta, want)
          const { home, ending } = loop.getTally()
          if (want)
            ran.current += played
          // With one home there is nothing left to teach, and That’ll do has to be there to press.
          if ((ran.current >= LEARNT_AFTER || home > 0) && !game.getView().save.seen.howToRun)
            game.change(save => ({ ...save, seen: { ...save.seen, howToRun: true } }))
          if (ending) {
            enter('over')
            endWith(ending, field)
            now.current.onOver({ count: flock.count, home, seconds: flock.seconds, given: round.seconds, noDusk: round.noDusk }, ending)
          }
          else if (played > 0 && senses.after(played, home) && !game.getView().save.seen.distance) {
            game.change(save => ({ ...save, seen: { ...save.seen, distance: true } }))
            setTooClose(true)
            pause()
          }
        }
        else if (now.current.phase === 'over') {
          loop.pass(delta, null)
          sinceOver += delta
          if (sinceOver > SETTLES_FOR)
            frames.setTier('still')
        }

        painter.current.paint({
          seconds: Math.min(0.1, delta / 1000),
          dusk: loop.getTally().ending === 'home' ? 0 : duskAt(flock, round.noDusk ? null : round.seconds),
          isShut: loop.getTally().ending === 'home',
          closer: isCalm() ? 0 : closerAt(sinceOpen),
          shake: shake && !isCalm() ? senses.shake() : undefined,
        })
      },
    })
    frames.start()
    return () => frames.stop()
  }, [isMoving, round, loop, steering, senses, enter, pause])

  useEffect(() => {
    if (!isActive && now.current.phase === 'running')
      pause()
  }, [isActive, pause])

  useEffect(() => {
    setInField(true)
    setPlaying(true)
    // Tests, and the playtest build's tools: the flock itself, to put the sheep where they are wanted.
    if (isMockBuild)
      Object.assign(globalThis, { __thatllDoPlaytestFlock: round.flock })
    return () => {
      setInField(false)
      setPlaying(false)
    }
  }, [round])

  return { phase, tally, steering, isTooClose, pause, carryOn, callItADay: loop.callItADay }
}
