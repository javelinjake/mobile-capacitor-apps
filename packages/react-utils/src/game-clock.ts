import { useEffect, useState } from 'react'

/**
 * A game's own clock. It reads like `performance.now()` but stands still while paused (the page hidden), so a round
 * timed from it picks up where it was when the player comes back instead of having run on (and been lost) unseen. Its
 * timers are in the same time: one waiting while the clock is paused does not fire until it resumes and the rest of
 * its wait has passed.
 */
export interface GameClock {
  /** Milliseconds on the game's clock. Only differences mean anything, as with `performance.now()`. */
  now: () => number
  /** Runs `run` once `ms` of the game's time has passed. Returns a function that cancels it. */
  after: (ms: number, run: () => void) => () => void
  /** Stops the clock: no timer fires until `resume`. */
  pause: () => void
  resume: () => void
  /** Whether the clock is stopped. */
  paused: () => boolean
}

interface Timer {
  due: number
  run: () => void
  handle?: ReturnType<typeof setTimeout>
}

/** A clock over `read` (the page's clock by default; a test passes its own). It starts running. */
export function createGameClock(read: () => number = () => performance.now()): GameClock {
  /** All the time spent paused so far, taken off the page's clock. */
  let away = 0
  /** When the current pause began on the page's clock, or null while running. */
  let pausedAt: number | null = null
  const timers = new Set<Timer>()

  const now = () => (pausedAt ?? read()) - away

  const arm = (timer: Timer) => {
    timer.handle = setTimeout(() => {
      timers.delete(timer)
      timer.run()
    }, Math.max(0, timer.due - now()))
  }

  return {
    now,
    after: (ms, run) => {
      const timer: Timer = { due: now() + ms, run }
      timers.add(timer)
      if (pausedAt === null)
        arm(timer)
      return () => {
        clearTimeout(timer.handle)
        timers.delete(timer)
      }
    },
    pause: () => {
      if (pausedAt !== null)
        return
      pausedAt = read()
      for (const timer of timers)
        clearTimeout(timer.handle)
    },
    resume: () => {
      if (pausedAt === null)
        return
      away += read() - pausedAt
      pausedAt = null
      // Each timer waits out only what was left of its wait when the clock stopped.
      for (const timer of timers)
        arm(timer)
    },
    paused: () => pausedAt !== null,
  }
}

export interface UseGameClockOptions {
  /** Stop the clock while the page is hidden (the app in the background, the phone locked). Default true. */
  pauseWhenHidden?: boolean
  /** The underlying clock, for tests. Default `performance.now()`. */
  read?: () => number
}

/**
 * A game clock for one mounted component: paused while the page is hidden, and when the component unmounts, so no
 * timer of a screen that has gone fires.
 */
export function useGameClock(options: UseGameClockOptions = {}): GameClock {
  const { pauseWhenHidden = true, read } = options
  const [clock] = useState(() => createGameClock(read))
  useEffect(() => {
    const sync = () => (pauseWhenHidden && document.hidden ? clock.pause() : clock.resume())
    sync()
    document.addEventListener('visibilitychange', sync)
    return () => {
      document.removeEventListener('visibilitychange', sync)
      clock.pause()
    }
  }, [clock, pauseWhenHidden])
  return clock
}
