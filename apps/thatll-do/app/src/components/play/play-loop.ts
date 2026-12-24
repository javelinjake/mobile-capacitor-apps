import type { Field, Flock } from '@ld/thatll-do-core'
import { createFixedStep } from '@ld/game'
import { countHome, STEP, stepFlock } from '@ld/thatll-do-core'

/** However long the screen was away, no more than this many steps are played for one frame. */
const MOST_STEPS_A_FRAME = 5

/** How a field ended: every sheep home, dusk, or the shepherd saying "That'll do". */
export type Ending = 'home' | 'dusk' | 'thatll-do'

export interface Tally {
  home: number
  /** Whole seconds until dusk. Null when dusk never comes. */
  left: number | null
  ending: Ending | null
}

export interface PlayLoop {
  flock: Flock
  field: Field
  /** What there is to read on the screen. The same object until something in it changes. */
  getTally: () => Tally
  subscribe: (listener: () => void) => () => void
  /** Real time has gone by. The dog makes for `want`, or stands still. Answers how much of the game was played, in seconds. */
  pass: (milliseconds: number, want: { x: number, y: number } | null) => number
  callItADay: () => void
}

/**
 * One go at a field, moved on by the clock. Knows nothing about screens. Every phone plays at the same speed. Once it is
 * over the sheep still move, so the last ones through the gate settle down, but nothing is counted.
 */
export function createPlayLoop({ field, flock, seconds }: { field: Field, flock: Flock, seconds: number | null }): PlayLoop {
  const steps = createFixedStep(STEP * 1000, MOST_STEPS_A_FRAME)
  const listeners = new Set<() => void>()
  const leftNow = () => seconds === null ? null : Math.max(0, Math.ceil(seconds - flock.seconds))
  let tally: Tally = { home: countHome(flock), left: leftNow(), ending: null }

  function show(next: Tally) {
    if (next.home === tally.home && next.left === tally.left && next.ending === tally.ending)
      return
    tally = next
    for (const listener of listeners)
      listener()
  }

  function endingNow(home: number): Ending | null {
    if (home === flock.count)
      return 'home'
    return seconds !== null && flock.seconds >= seconds ? 'dusk' : null
  }

  return {
    flock,
    field,
    getTally: () => tally,
    subscribe(listener) {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
    pass(milliseconds, want) {
      let played = 0
      let isStopped = false
      steps.advance(milliseconds, () => {
        // The very step it ends on is the last one, so the time is right to a sixtieth however slow the phone.
        if (isStopped)
          return
        const before = flock.seconds
        stepFlock(flock, field, tally.ending ? flock.dog : want ?? flock.dog, STEP)
        if (tally.ending) {
          flock.seconds = before
          return
        }
        played += STEP
        const home = countHome(flock)
        const ending = endingNow(home)
        show({ home, left: leftNow(), ending })
        isStopped = ending !== null
      })
      return played
    },
    callItADay() {
      if (!tally.ending)
        show({ ...tally, ending: 'thatll-do' })
    },
  }
}
