import type { IdleClocks } from '@ld/game'

/**
 * The game's clocks, kept out of components. There is no server: the phone's clock is trusted for time away, for eight
 * hours at most, never backwards and never twice (`createIdleSession` in `@ld/game`).
 */
export const clocks: IdleClocks = {
  steady: () => performance.now(),
  wall: () => Date.now(),
}
