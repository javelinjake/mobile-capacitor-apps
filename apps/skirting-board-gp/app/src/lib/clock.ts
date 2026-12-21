/**
 * The game's clocks, kept out of components (which never read clocks). The render clock is steady and shares the
 * animation frames' time base; the wall clock measures time away. There is no server: the phone's clock is trusted for
 * time away, capped at a day, never negative and never paid twice (see `@ld/game` createIdleSession).
 */
export function renderNow(): number {
  return performance.now()
}

export function wallNow(): number {
  return Date.now()
}
