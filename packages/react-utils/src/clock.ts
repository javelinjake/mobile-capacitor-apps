import { useMemo, useSyncExternalStore } from 'react'

/**
 * Clocks for countdowns and timers. One shared interval per tick length, however many components read it, so a
 * screen with ten countdowns still wakes once a second.
 */
interface Ticker {
  listeners: Set<() => void>
  timer?: ReturnType<typeof setInterval>
}

const tickers = new Map<number, Ticker>()

function subscribeTo(intervalMs: number) {
  return (listener: () => void) => {
    let ticker = tickers.get(intervalMs)
    if (!ticker) {
      ticker = { listeners: new Set() }
      tickers.set(intervalMs, ticker)
    }
    const current = ticker
    current.listeners.add(listener)
    current.timer ??= setInterval(() => current.listeners.forEach(notify => notify()), intervalMs)
    return () => {
      current.listeners.delete(listener)
      if (current.listeners.size === 0) {
        clearInterval(current.timer)
        current.timer = undefined
        tickers.delete(intervalMs)
      }
    }
  }
}

/** The device clock rounded down to the tick, so the snapshot is stable between ticks (useSyncExternalStore needs that). */
function snapshotOf(intervalMs: number) {
  return () => Math.floor(Date.now() / intervalMs) * intervalMs
}

const subscribers = new Map<number, ReturnType<typeof subscribeTo>>()
const snapshots = new Map<number, () => number>()

/** The device's time in epoch ms, re-rendering every `intervalMs` (rounded down to it). */
export function useNow(intervalMs = 1000): number {
  let subscribe = subscribers.get(intervalMs)
  if (!subscribe) {
    subscribe = subscribeTo(intervalMs)
    subscribers.set(intervalMs, subscribe)
  }
  let snapshot = snapshots.get(intervalMs)
  if (!snapshot) {
    snapshot = snapshotOf(intervalMs)
    snapshots.set(intervalMs, snapshot)
  }
  return useSyncExternalStore(subscribe, snapshot, snapshot)
}

/**
 * The offset between a server timestamp and the device clock, measured now. Server minus device: add it to
 * `Date.now()` to get the server's time.
 */
export function serverOffset(serverTimeMs: number | null | undefined, deviceNowMs: number): number {
  return typeof serverTimeMs === 'number' && Number.isFinite(serverTimeMs) ? serverTimeMs - deviceNowMs : 0
}

/**
 * The server's idea of now, ticking every second, so countdowns follow the server's clock and not a phone with the
 * wrong time. Pass the server time from a response (for example a `now` field) and, when the response may have come
 * from a cache, when it arrived: TanStack Query's `dataUpdatedAt`. Without it the offset is measured at render, so a
 * response restored from the persisted cache would put the clock back by the cache's age. With no server time it is
 * the device clock.
 */
export function useServerNow(serverTimeMs?: number | null, intervalMs = 1000, receivedAtMs?: number): number {
  const offset = useMemo(
    () => serverOffset(serverTimeMs, receivedAtMs !== undefined && receivedAtMs > 0 ? receivedAtMs : Date.now()),
    [serverTimeMs, receivedAtMs],
  )
  return useNow(intervalMs) + offset
}

export interface CountdownState {
  /** Milliseconds left, never below 0. */
  remainingMs: number
  done: boolean
}

/** Time left until `to` (epoch ms) at `now`. Pure: pass `useNow()` or `useServerNow(...)` as `now`. */
export function countdownState(to: number, now: number): CountdownState {
  const remainingMs = Math.max(0, to - now)
  return { remainingMs, done: remainingMs === 0 }
}

/** The same as `countdownState`, as a hook, so a component reads naturally: `useCountdown(deadline, now)`. */
export function useCountdown(to: number, now: number): CountdownState {
  return useMemo(() => countdownState(to, now), [to, now])
}
