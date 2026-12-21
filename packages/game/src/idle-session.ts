/**
 * The one clock an idle game pays time from. While the game is open it pays steady (monotonic) time in small steps;
 * when it comes back from the background or a cold start it pays the wall-clock gap once, capped. It never pays the
 * same stretch twice, and it never pays time from before a save:
 *
 * - The watermark is the wall-clock moment up to which time has been paid. It is saved with the game, in the same
 *   record, and only moves forward. A clock set back pays nothing until it catches up.
 * - Foreground time is paid from the steady clock, and moves the watermark on by the same amount. The catch-up on
 *   return pays only the wall-clock time beyond that, so a stretch is paid by one clock or the other, not both.
 * - Time away beyond the cap is not paid, now or later: the watermark moves to now.
 *
 * The session decides how much time to pay; `pay` (the game's rules) decides what it is worth. Pass both clocks in.
 */
export interface IdleClocks {
  /** A steady clock in milliseconds that never jumps, such as `performance.now`. Fractions are kept. */
  steady: () => number
  /** The wall clock in UTC milliseconds, such as `Date.now`. It can jump either way. */
  wall: () => number
}

export type IdlePayMode = 'foreground' | 'away'

export interface IdleSessionOptions {
  clocks: IdleClocks
  /** The most time away paid on return. */
  awayCapMs: number
  /** Pays `ms` whole milliseconds of game time. */
  pay: (ms: number, mode: IdlePayMode) => void
}

export interface IdleCatchUp {
  /** Time paid for being away. */
  paidMs: number
  /** Time away that was not paid: beyond the cap. */
  forfeitMs: number
}

export interface IdleSession {
  /** Starts from a saved watermark and pays the time since then. A new game passes none and starts now. */
  start: (watermark?: number) => IdleCatchUp
  /** Pays the foreground time since the last tick. Call it on a timer and before every player action. */
  tick: () => number
  /** The game is going to the background: pays up to now and stops. Repeated calls do nothing. */
  pause: () => void
  /** The game is back: pays the time away once. Repeated calls, or a call while running, pay nothing. */
  resume: () => IdleCatchUp
  /** Where paid time has reached, to save with the game. */
  watermark: () => number
  running: () => boolean
}

export function createIdleSession(options: IdleSessionOptions): IdleSession {
  const { clocks, awayCapMs, pay } = options
  let mark = 0
  let lastSteady = 0
  /** Steady time measured but not yet paid: less than a millisecond. */
  let carry = 0
  let active = false

  function catchUp(): IdleCatchUp {
    const now = clocks.wall()
    const gap = Math.max(0, Math.floor(now - mark))
    const paidMs = Math.min(gap, awayCapMs)
    if (paidMs > 0)
      pay(paidMs, 'away')
    mark = Math.max(mark, now)
    lastSteady = clocks.steady()
    carry = 0
    active = true
    return { paidMs, forfeitMs: gap - paidMs }
  }

  function tick(): number {
    if (!active)
      return 0
    const now = clocks.steady()
    const elapsed = Math.max(0, now - lastSteady) + carry
    lastSteady = now
    const whole = Math.floor(elapsed)
    carry = elapsed - whole
    if (whole > 0) {
      pay(whole, 'foreground')
      mark += whole
    }
    return whole
  }

  return {
    start(watermark) {
      mark = watermark ?? clocks.wall()
      active = false
      return catchUp()
    },
    tick,
    pause() {
      if (!active)
        return
      tick()
      active = false
    },
    resume() {
      if (active)
        return { paidMs: 0, forfeitMs: 0 }
      return catchUp()
    },
    watermark: () => mark,
    running: () => active,
  }
}
